#!/usr/bin/env python3
"""Hermes isolated regression launcher. Pinned to release 816ca52..."""
import ctypes
import ctypes.util
import errno
import hashlib
import json
import os
import platform
import shutil
import socket
import stat
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

SHA = "816ca52cb2196c5d9dc8f7e1da0dc5829d674061"
OPENSSL_CONFIG = Path("/etc/ssl/openssl.cnf")
NODE_RUNTIME_ROOT = Path("/opt/hermes/tools/node-26.12.1-linux-x64")
PYTHON_RUNTIME_ROOT = Path("/opt/hermes/tools/python-3.14.9+20261021-linux-x64")
SUITES = (
    "scripts/test-boundary-negative.js",
    "scripts/test-canonical-runner-parameterization.mjs",
    "scripts/test-editorial-grounding-generalization-v2.js",
    "scripts/test-execution-integrity-governance.mjs",
    "scripts/test-integrity-and-editorial-remediation.mjs",
    "scripts/test-olci-writeback.js",
    "scripts/test-staff-experience-brief.js",
    "scripts/test-text-only-boundary.mjs",
)
FIXTURES = (
    "scripts/fixtures/test-host-attestation.mjs",
    "scripts/fixtures/test-paid-authorization-fixture.mjs",
)
DENY_SYSCALLS = (
    "socket", "connect", "accept", "accept4", "bind", "listen",
    "sendto", "recvfrom", "sendmsg", "recvmsg", "sendmmsg", "recvmmsg",
    "shutdown", "io_uring_setup", "io_uring_enter", "io_uring_register",
)
BLOCKED_DIRS = {
    ".git", ".aws", ".codex", ".wrangler", "shared-memory",
    "secrets", "credentials", "state", "audit-export", "data-sample-articles",
}
SENSITIVE_SUFFIXES = {".pem", ".key", ".p12", ".pfx", ".sqlite", ".sqlite3", ".db"}

class LauncherError(RuntimeError):
    pass

def require(condition, message):
    if not condition:
        raise LauncherError(message)

def fail(message, code=2):
    print(f"FAIL_CLOSED: {message}", file=sys.stderr, flush=True)
    raise SystemExit(code)

def prepare_candidate_layout(candidate):
    """Shell mktemp owns candidate creation; validate emptiness before children."""
    require(candidate.is_dir(), "candidate must already exist (create it with mktemp)")
    require(next(candidate.iterdir(), None) is None, "candidate directory is not empty")
    (candidate / "home").mkdir(mode=0o700)
    (candidate / "tmp").mkdir(mode=0o700)

def remove_tree(path):
    """Remove a disposable tree, clearing read-only bits when required by Windows."""
    def make_writable(function, target, exc):
        os.chmod(target, 0o700)
        function(target)
    shutil.rmtree(path, onexc=make_writable)

def directory_lifecycle_self_test():
    with tempfile.TemporaryDirectory(prefix="hermes-lifecycle-") as root:
        shell_mktemp_dir = Path(root) / "candidate"
        shell_mktemp_dir.mkdir()
        prepare_candidate_layout(shell_mktemp_dir)
        assert (shell_mktemp_dir / "home").is_dir()
        assert (shell_mktemp_dir / "tmp").is_dir()
        assert len(list(shell_mktemp_dir.iterdir())) == 2
        try:
            prepare_candidate_layout(shell_mktemp_dir)
        except LauncherError:
            pass
        else:
            raise AssertionError("second initialization must reject the non-empty candidate")
        prepopulated = Path(root) / "prepopulated"
        prepopulated.mkdir()
        (prepopulated / "sentinel").write_text("keep")
        try:
            prepare_candidate_layout(prepopulated)
        except LauncherError:
            pass
        else:
            raise AssertionError("pre-populated candidate must be rejected")
        assert not (prepopulated / "home").exists()
        assert not (prepopulated / "tmp").exists()
        assert (prepopulated / "sentinel").read_text() == "keep"
    with tempfile.TemporaryDirectory(prefix="hermes-cleanup-") as root:
        disposable = Path(root) / "candidate"
        disposable.mkdir()
        readonly = disposable / "readonly-fixture"
        readonly.write_text("synthetic", encoding="utf-8")
        readonly.chmod(0o400)
        remove_tree(disposable)
        assert not disposable.exists()
    print("DIRECTORY_LIFECYCLE_AND_CLEANUP_FIXTURES=PASS")

def close_inherited_fds():
    if hasattr(os, "close_range"):
        os.close_range(3, 2**31 - 1)
    else:
        for fd in range(3, os.sysconf("SC_OPEN_MAX")):
            try:
                os.close(fd)
            except OSError:
                pass

def sensitive_name(name):
    low = name.lower()
    return (low.startswith(".env") or low in {".dev.vars", ".npmrc"}
            or "credential" in low or "secret" in low
            or Path(low).suffix in SENSITIVE_SUFFIXES)

def archive_path_allowed(name):
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts or not p.parts:
        return False
    if p.parts[0] not in {"scripts", "src", "db"} and name not in {
        "package.json", "package-lock.json"
    }:
        return False
    parts = {part.lower() for part in p.parts}
    if parts & BLOCKED_DIRS or any(sensitive_name(part) for part in p.parts):
        return False
    if any(p.parts[i:i+2] == ("storage", "masters")
           for i in range(len(p.parts) - 1)):
        return False
    return True

def run(argv, *, env, cwd=None, capture=False):
    return subprocess.run(argv, cwd=cwd, env=env, close_fds=True, check=False,
                          text=True, capture_output=capture)

def source_git(source, git, env):
    source = source.resolve(strict=True)
    require(os.access(source, os.R_OK | os.X_OK), "hermes cannot read/traverse source checkout")
    st = source.stat()
    safe = [git, "-c", f"safe.directory={source}", "-C", str(source)]
    git_dir = run(safe + ["rev-parse", "--absolute-git-dir"], env=env, capture=True)
    require(git_dir.returncode == 0, "Git metadata is unreadable to hermes")
    gd = Path(git_dir.stdout.strip())
    require(os.access(gd, os.R_OK | os.X_OK), "hermes cannot read/traverse Git object directory")
    gdst = gd.stat()
    print(f"SOURCE_REPO_OWNER={st.st_uid}:{st.st_gid} GIT_DIR_OWNER={gdst.st_uid}:{gdst.st_gid} HERMES={os.getuid()}:{os.getgid()}")
    print(f"SOURCE_GIT_DIR={gd} ACCESS=PASS SAFE_DIRECTORY=COMMAND_SCOPED")
    resolved = run(safe + ["rev-parse", "--verify", f"{SHA}^{{commit}}"], env=env, capture=True)
    require(resolved.returncode == 0 and resolved.stdout.strip() == SHA,
            "pinned release SHA is unavailable to hermes")
    return source, safe

def git_blob_bytes(git, mirror, revision, rel_path, env):
    result = subprocess.run(
        [git, "--git-dir", str(mirror), "cat-file", "blob", f"{revision}:{rel_path}"],
        env=env, close_fds=True, check=False, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    require(result.returncode == 0,
            f"pinned Git blob unavailable for extracted path: {rel_path}")
    return result.stdout

def validate_portable_manifest(tree, mirror, git, env, node):
    """Use the pinned builder's real import closure and verify extracted bytes."""
    manifest_env = dict(env)
    manifest_env["GIT_DIR"] = str(mirror)
    manifest_env["GIT_WORK_TREE"] = str(tree)
    manifest_env.pop("GIT_INDEX_FILE", None)
    builder = tree / "scripts/build-remediation-release-manifest.mjs"
    require(builder.is_file(), "pinned manifest builder was not extracted")
    result = run([node, str(builder), "--baseline", SHA],
                 env=manifest_env, cwd=tree, capture=True)
    require(result.returncode == 0,
            f"pinned manifest builder failed: {result.stderr[-1200:]}")
    manifest_path = tree / "state/hosted-release-staging/remediation-manifest.json"
    require(manifest_path.is_file(), "pinned manifest output is missing")
    manifest = json.loads(manifest_path.read_text())
    require(manifest.get("baseline_commit") == SHA,
            "manifest baseline does not match pinned release")
    entries = {entry.get("path"): entry
               for entry in manifest.get("hosted_portable_tests", [])}
    for rel_path in (*SUITES, *FIXTURES):
        entry = entries.get(rel_path)
        require(entry is not None and entry.get("hosted_portable") is True,
                f"portable suite/fixture absent from actual manifest closure: {rel_path}")
        extracted = (tree / rel_path).read_bytes()
        pinned = git_blob_bytes(git, mirror, SHA, rel_path, env)
        extracted_hash = hashlib.sha256(extracted).hexdigest()
        pinned_hash = hashlib.sha256(pinned).hexdigest()
        require(entry.get("bytes") == len(extracted)
                and entry.get("sha256") == extracted_hash
                and extracted_hash == pinned_hash,
                f"manifest or extracted fixture integrity mismatch: {rel_path}")
    print("PORTABLE_MANIFEST_MEMBERSHIP=PASS SUITES=8 FIXTURES=2")
    print("EXTRACTED_PINNED_FILE_INTEGRITY=PASS FILES=10")

def make_candidate(source, candidate, git, env):
    """Validate shell-created dir first, then initialize it exactly once."""
    prepare_candidate_layout(candidate)
    source, source_git_cmd = source_git(source, git, env)
    mirror = candidate / "source.git"
    init = run([git, "init", "--bare", "--quiet", str(mirror)], env=env, capture=True)
    require(init.returncode == 0, "isolated bare mirror initialization failed")
    fetch = run([git, "-c", f"safe.directory={source}", "-c", f"safe.directory={mirror}",
                 "-C", str(mirror), "fetch", "--no-tags", "--depth=1", str(source), SHA],
                env=env, capture=True)
    print(f"ISOLATED_FETCH_EXIT={fetch.returncode}")
    require(fetch.returncode == 0, f"isolated SHA fetch failed: {fetch.stderr[-1200:]}")
    have = run([git, "-C", str(mirror), "rev-parse", "--verify", f"{SHA}^{{commit}}"],
               env=env, capture=True)
    require(have.returncode == 0 and have.stdout.strip() == SHA,
            "isolated mirror does not contain the pinned SHA")

    tree = candidate / "repo"
    tree.mkdir()
    proc = subprocess.Popen([git, "-C", str(mirror), "archive", "--format=tar", SHA],
                            env=env, close_fds=True, stdout=subprocess.PIPE)
    with tarfile.open(fileobj=proc.stdout, mode="r|") as archive:
        for member in archive:
            if not archive_path_allowed(member.name):
                continue
            target = tree.joinpath(*PurePosixPath(member.name).parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            elif member.isfile():
                target.parent.mkdir(parents=True, exist_ok=True)
                source_file = archive.extractfile(member)
                require(source_file is not None, f"cannot read archived path: {member.name}")
                with source_file, target.open("xb") as out:
                    shutil.copyfileobj(source_file, out)
                target.chmod(0o755 if member.mode & 0o111 else 0o644)
            # Links and special files are intentionally never extracted.
    require(proc.wait() == 0, "git archive from isolated mirror failed")
    node = shutil.which("node")
    require(node is not None, "node unavailable for pinned manifest validation")
    validate_portable_manifest(tree, mirror, git, env, node)
    remove_tree(mirror)

    lock_path = tree / "package-lock.json"
    require(lock_path.is_file() and (tree / "package.json").is_file(),
            "pinned package files are missing")
    lock_hash = hashlib.sha256(lock_path.read_bytes()).hexdigest()
    npm = shutil.which("npm")
    require(npm is not None, "npm unavailable for locked dependency installation")
    npm_userconfig = candidate / "npm-userconfig.empty"
    npm_globalconfig = candidate / "npm-globalconfig.empty"
    for config_path in (npm_userconfig, npm_globalconfig):
        with config_path.open("xb"):
            pass
        config_path.chmod(0o600)
    npm_env = dict(env)
    npm_env.update({
        "NPM_CONFIG_USERCONFIG": str(npm_userconfig),
        "NPM_CONFIG_GLOBALCONFIG": str(npm_globalconfig),
        "NPM_CONFIG_CACHE": str(candidate / "npm-cache"),
        "NPM_CONFIG_AUDIT": "false", "NPM_CONFIG_FUND": "false",
        "NPM_CONFIG_UPDATE_NOTIFIER": "false",
    })
    install = run([npm, "ci", "--prefix", str(tree), "--ignore-scripts",
                   "--no-audit", "--no-fund", "--strict-ssl=true"],
                  env=npm_env, cwd=tree, capture=True)
    print(f"NPM_CI_EXIT={install.returncode}")
    require(install.returncode == 0, f"locked npm ci failed: {install.stderr[-1200:]}")
    require(hashlib.sha256(lock_path.read_bytes()).hexdigest() == lock_hash,
            "npm changed package-lock.json")
    installed_path = tree / "node_modules/.package-lock.json"
    require(installed_path.is_file(), "npm installed lock record is missing")
    lock, installed = json.loads(lock_path.read_text()), json.loads(installed_path.read_text())
    require(lock.get("lockfileVersion") == installed.get("lockfileVersion"),
            "installed and committed lockfile formats differ")
    checked = 0
    for rel, expected in lock.get("packages", {}).items():
        if not rel or not expected.get("version"):
            continue
        actual = installed.get("packages", {}).get(rel)
        if actual is None and expected.get("optional"):
            continue
        require(actual is not None, f"locked package absent after npm ci: {rel}")
        for key in ("version", "resolved", "integrity"):
            if expected.get(key):
                require(actual.get(key) == expected[key], f"lock provenance mismatch: {rel}/{key}")
        checked += 1
    print(f"LOCK_PROVENANCE=PASS SHA256={lock_hash} ENTRIES={checked}")
    return tree

def syscall(libc, number, *args):
    return libc.syscall(ctypes.c_long(number), *args)

def verify_runtime_paths(node, python, *, tools_root=Path("/opt/hermes/tools"),
                         node_root=NODE_RUNTIME_ROOT, python_root=PYTHON_RUNTIME_ROOT):
    """Resolve and pin runtime executables to their versioned tools installs."""
    tools = Path(tools_root).resolve(strict=True)
    roots = (Path(node_root).resolve(strict=True), Path(python_root).resolve(strict=True))
    require(tools.is_dir(), "Hermes tools root is not a directory")
    for label, root in zip(("Node", "Python"), roots):
        require(root.is_dir() and root.is_relative_to(tools),
                f"{label} runtime root escapes the approved tools directory: {root}")
    expected_paths = (roots[0] / "bin/node", roots[1] / "bin/python3.14")
    actual_paths = (Path(node).resolve(strict=True), Path(python).resolve(strict=True))
    for label, actual, expected, root in zip(
            ("Node", "Python"), actual_paths, expected_paths, roots):
        expected = expected.resolve(strict=True)
        require(actual == expected and actual.is_relative_to(root),
                f"unexpected {label} executable or symlink target: {actual}")
        require(actual.is_file() and os.access(actual, os.R_OK | os.X_OK),
                f"{label} runtime executable is not readable/executable: {actual}")
        print(f"{label.upper()}_EXECUTABLE_CANONICAL={actual}")
    return roots

def verify_openssl_config(config_path=OPENSSL_CONFIG, canonical=OPENSSL_CONFIG):
    """Require the exact canonical OpenSSL config to be a regular, non-symlink file."""
    path, expected = Path(config_path), Path(canonical)
    require(path.is_absolute() and expected.is_absolute() and path == expected,
            f"unexpected OpenSSL config path: {path}")
    try:
        metadata = path.lstat()
        resolved = path.resolve(strict=True)
    except OSError as exc:
        raise LauncherError(f"OpenSSL configuration unavailable: {path}; errno={exc.errno}") from exc
    require(not stat.S_ISLNK(metadata.st_mode),
            f"OpenSSL configuration must not be a symlink: {path}")
    require(stat.S_ISREG(metadata.st_mode),
            f"OpenSSL configuration is not a regular file: {path}")
    require(resolved == expected,
            f"OpenSSL configuration resolves unexpectedly: {resolved}")
    print(f"OPENSSL_CONFIG_VALIDATED={resolved} TYPE=REGULAR SYMLINK=NO")
    return path

def install_landlock(libc, candidate, executables, runtime_roots):
    require(platform.machine().lower() in {"x86_64", "amd64"}, "x86_64 required")
    CREATE, ADD_RULE, RESTRICT = 444, 445, 446
    class RulesetAttr(ctypes.Structure):
        _fields_ = [("handled_access_fs", ctypes.c_uint64),
                    ("handled_access_net", ctypes.c_uint64),
                    ("scoped", ctypes.c_uint64)]
    class PathBeneathAttr(ctypes.Structure):
        _fields_ = [("allowed_access", ctypes.c_uint64),
                    ("parent_fd", ctypes.c_int), ("reserved", ctypes.c_uint32)]
    abi = syscall(libc, CREATE, ctypes.c_void_p(), ctypes.c_size_t(0), ctypes.c_uint(1))
    require(abi >= 1, f"Landlock unavailable: errno={ctypes.get_errno()}")
    handled = (1 << 13) - 1
    if abi >= 2: handled |= 1 << 13
    if abi >= 3: handled |= 1 << 14
    if abi >= 5: handled |= 1 << 15
    attr = RulesetAttr(handled, 0, 0)
    ruleset = syscall(libc, CREATE, ctypes.cast(ctypes.byref(attr), ctypes.c_void_p),
                      ctypes.c_size_t(ctypes.sizeof(attr)), ctypes.c_uint(0))
    require(ruleset >= 0, f"Landlock ruleset create failed: errno={ctypes.get_errno()}")

    def add_path(path, mask):
        fd = os.open(path, getattr(os, "O_PATH", 0o10000000) | os.O_CLOEXEC)
        try:
            rule = PathBeneathAttr(mask, fd, 0)
            rc = syscall(libc, ADD_RULE, ctypes.c_int(ruleset), ctypes.c_int(1),
                         ctypes.cast(ctypes.byref(rule), ctypes.c_void_p), ctypes.c_uint(0))
            require(rc == 0, f"Landlock path rule failed: {path}; errno={ctypes.get_errno()}")
        finally:
            os.close(fd)
    try:
        add_path(candidate, handled)  # Full access only inside disposable candidate.
        readonly_dirs = (1 << 0) | (1 << 2) | (1 << 3)  # EXECUTE, READ_FILE, READ_DIR
        roots = tuple(Path(p).resolve() for p in ("/usr", "/bin", "/sbin", "/lib", "/lib64")
                      if Path(p).exists())
        for root in roots:
            add_path(root, readonly_dirs)
        openssl_config = verify_openssl_config()
        for directory in (openssl_config.parent.parent, openssl_config.parent):
            try:
                metadata = directory.lstat()
                resolved = directory.resolve(strict=True)
            except OSError as exc:
                raise LauncherError(
                    f"OpenSSL parent directory unavailable: {directory}; errno={exc.errno}") from exc
            require(stat.S_ISDIR(metadata.st_mode) and resolved == directory,
                    f"unexpected OpenSSL parent directory or symlink: {directory}")
            add_path(directory, 1 << 0)  # EXECUTE only for pathname traversal.
        add_path(openssl_config, 1 << 2)  # READ_FILE only; no writes.
        print("OPENSSL_CONFIG_ALLOWLIST=/etc/ssl/openssl.cnf READ_FILE_ONLY")
        tools_root = Path("/opt/hermes/tools").resolve(strict=True)
        canonical_runtime_roots = tuple(Path(root).resolve(strict=True)
                                        for root in runtime_roots)
        require(len(canonical_runtime_roots) == 2
                and all(root.is_relative_to(tools_root) for root in canonical_runtime_roots),
                "runtime allowlist is outside the approved versioned tools tree")
        runtime_readonly = (1 << 2) | (1 << 3)  # READ_FILE | READ_DIR; no writes/exec.
        for root in canonical_runtime_roots:
            require(root.is_dir(), f"runtime installation missing: {root}")
            add_path(root, runtime_readonly)
        runtime_executables = (
            (canonical_runtime_roots[0] / "bin/node").resolve(strict=True),
            (canonical_runtime_roots[1] / "bin/python3.14").resolve(strict=True),
        )
        for executable, root in zip(runtime_executables, canonical_runtime_roots):
            require(executable.is_relative_to(root) and executable.is_file(),
                    f"runtime executable escapes its versioned installation: {executable}")
            add_path(executable, (1 << 0) | (1 << 2))  # EXECUTE | READ_FILE only.
        if Path("/etc/ld.so.cache").exists():
            add_path("/etc/ld.so.cache", 1 << 2)  # regular file: READ_FILE only
        if Path("/dev/null").exists():
            add_path("/dev/null", (1 << 1) | (1 << 2))  # device: READ_FILE | WRITE_FILE
        for device in ("/dev/urandom", "/dev/random"):
            if Path(device).exists():
                add_path(device, 1 << 2)  # device: READ_FILE only
        for exe in executables:
            resolved = Path(exe).resolve(strict=True)
            require(any(resolved.is_relative_to(root) for root in (*roots, *canonical_runtime_roots)),
                    f"executable path not permitted by Landlock: {resolved}")
            print(f"PERMITTED_EXECUTABLE={resolved}")
        libc.prctl.argtypes = [ctypes.c_int, ctypes.c_ulong, ctypes.c_ulong,
                               ctypes.c_ulong, ctypes.c_ulong]
        libc.prctl.restype = ctypes.c_int
        require(libc.prctl(38, 1, 0, 0, 0) == 0,
                f"PR_SET_NO_NEW_PRIVS failed: errno={ctypes.get_errno()}")
        rc = syscall(libc, RESTRICT, ctypes.c_int(ruleset), ctypes.c_uint(0))
        require(rc == 0, f"Landlock restrict_self failed: errno={ctypes.get_errno()}")
    finally:
        os.close(ruleset)
    print(f"LANDLOCK_ABI={abi} EXIT=0")

class ScmpArgCmp(ctypes.Structure):
    _fields_ = [("arg", ctypes.c_uint), ("op", ctypes.c_int),
                ("datum_a", ctypes.c_uint64), ("datum_b", ctypes.c_uint64)]

def add_socketpair_compatibility_rules(lib, ctx, deny):
    """Allow only Node's AF_UNIX/SOCK_STREAM|SOCK_CLOEXEC socketpair tuple."""
    require(hasattr(socket, "SOCK_CLOEXEC"), "SOCK_CLOEXEC unavailable")
    lib.seccomp_rule_add_array.argtypes = [
        ctypes.c_void_p, ctypes.c_uint32, ctypes.c_int, ctypes.c_uint,
        ctypes.POINTER(ScmpArgCmp)]
    lib.seccomp_rule_add_array.restype = ctypes.c_int
    nr = lib.seccomp_syscall_resolve_name(b"socketpair")
    require(nr >= 0, "mandatory socketpair syscall resolution unavailable")
    allowed = (socket.AF_UNIX, socket.SOCK_STREAM | socket.SOCK_CLOEXEC, 0)
    # Separate deny rules are ORed: any one argument mismatch is denied.
    for arg, value in enumerate(allowed):
        cmp = ScmpArgCmp(arg, 1, value, 0)  # SCMP_CMP_NE
        rc = lib.seccomp_rule_add_array(ctx, deny, nr, 1, ctypes.byref(cmp))
        require(rc == 0, f"socketpair argument filter unavailable: arg{arg}")
    print("SECCOMP_SOCKETPAIR_ALLOWLIST=AF_UNIX_STREAM_CLOEXEC_ONLY")

def install_seccomp(lib):
    lib.seccomp_init.argtypes = [ctypes.c_uint32]
    lib.seccomp_init.restype = ctypes.c_void_p
    lib.seccomp_syscall_resolve_name.argtypes = [ctypes.c_char_p]
    lib.seccomp_syscall_resolve_name.restype = ctypes.c_int
    lib.seccomp_attr_set.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_uint32]
    lib.seccomp_attr_set.restype = ctypes.c_int
    lib.seccomp_rule_add.argtypes = [ctypes.c_void_p, ctypes.c_uint32,
                                     ctypes.c_int, ctypes.c_uint]
    lib.seccomp_rule_add.restype = ctypes.c_int
    lib.seccomp_load.argtypes = [ctypes.c_void_p]
    lib.seccomp_load.restype = ctypes.c_int
    lib.seccomp_release.argtypes = [ctypes.c_void_p]
    lib.seccomp_release.restype = None
    ctx = lib.seccomp_init(0x7FFF0000)  # SCMP_ACT_ALLOW; explicit deny rules below.
    require(bool(ctx), "seccomp_init failed")
    try:
        require(lib.seccomp_attr_set(ctx, 4, 1) == 0, "seccomp TSYNC failed")
        deny = 0x00050000 | errno.EPERM  # SCMP_ACT_ERRNO(EPERM)
        for name in DENY_SYSCALLS:
            nr = lib.seccomp_syscall_resolve_name(name.encode())
            require(nr >= 0 and lib.seccomp_rule_add(ctx, deny, nr, 0) == 0,
                    f"mandatory seccomp denial unavailable: {name}")
        add_socketpair_compatibility_rules(lib, ctx, deny)
        require(lib.seccomp_load(ctx) == 0, "seccomp_load failed")
    finally:
        lib.seccomp_release(ctx)
    print("SECCOMP_LOAD_EXIT=0")

def fs_denied(path):
    try:
        Path(path).read_bytes()
    except OSError as exc:
        require(exc.errno in (errno.EACCES, errno.EPERM),
                f"outside sentinel returned unexpected errno={exc.errno}")
        return
    raise LauncherError("Landlock allowed the outside synthetic sentinel")

def make_unix_probe(candidate, outside):
    path = outside.parent / f"unix-connect-probe-{os.getpid()}.sock"
    require(not path.exists() and not path.resolve().is_relative_to(candidate),
            "external Unix socket probe path is occupied or inside candidate")
    listener = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    listener.bind(str(path))
    listener.listen(1)
    clients = [socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) for _ in range(3)]
    preflight = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
    preflight.settimeout(2)
    preflight.connect(str(path))
    accepted, _ = listener.accept()
    accepted.close()
    preflight.close()
    return listener, clients, path

def verify_restrictions(node, python, env, candidate, outside, libc,
                        unix_clients, unix_path):
    inside = candidate / "probe-inside.txt"
    inside.write_text("HERMES_SANDBOX_SENTINEL")
    require(inside.read_text() == "HERMES_SANDBOX_SENTINEL", "inside sentinel unreadable")
    fs_denied(outside)
    for family in (socket.AF_INET, socket.AF_INET6):
        try:
            socket.socket(family, socket.SOCK_STREAM)
        except OSError as exc:
            require(exc.errno == errno.EPERM, f"parent socket denial errno={exc.errno}")
        else:
            raise LauncherError(f"parent socket family {family} was allowed")
    try:
        unix_clients[0].connect(str(unix_path))
    except OSError as exc:
        require(exc.errno in (errno.EACCES, errno.EPERM),
                f"parent AF_UNIX connect errno={exc.errno}")
        print(f"PYTHON_PARENT_UNIX_CONNECT_DENIED_ERRNO={exc.errno}")
    else:
        raise LauncherError("parent AF_UNIX connect was allowed")
    libc.syscall.restype = ctypes.c_long
    params = ctypes.create_string_buffer(256)
    ring = libc.syscall(ctypes.c_long(425), ctypes.c_uint(1),
                       ctypes.cast(params, ctypes.c_void_p))
    if ring >= 0:
        os.close(ring)
        raise LauncherError("parent io_uring_setup was allowed")
    require(ctypes.get_errno() == errno.EPERM,
            f"parent io_uring_setup denial errno={ctypes.get_errno()}")
    print("PYTHON_PARENT_PROBES_PASS", flush=True)

    py_probe = r'''import ctypes,errno,os,socket,sys
from pathlib import Path
o,i,fd,unix_path=sys.argv[1:5]
assert Path(i).read_text()=="HERMES_SANDBOX_SENTINEL"
try: Path(o).read_bytes()
except OSError as e: assert e.errno in (errno.EACCES,errno.EPERM),e
else: raise SystemExit("outside file readable")
for f in (socket.AF_INET,socket.AF_INET6):
 try: socket.socket(f,socket.SOCK_STREAM)
 except OSError as e: assert e.errno==errno.EPERM,e
 else: raise SystemExit("socket allowed")
s=socket.socket(fileno=int(fd))
try: s.connect(unix_path)
except OSError as e:
 assert e.errno in (errno.EACCES,errno.EPERM),e
 print("PYTHON_CHILD_UNIX_CONNECT_DENIED_ERRNO="+str(e.errno),flush=True)
else: raise SystemExit("AF_UNIX connect allowed")
l=ctypes.CDLL(None,use_errno=True); l.syscall.restype=ctypes.c_long
p=ctypes.create_string_buffer(256)
r=l.syscall(ctypes.c_long(425),ctypes.c_uint(1),ctypes.cast(p,ctypes.c_void_p))
if r>=0: os.close(r); raise SystemExit("io_uring allowed")
assert ctypes.get_errno()==errno.EPERM
print("PYTHON_CHILD_PROBES_PASS",flush=True)
'''
    py_args = [python, "-c", py_probe, str(outside), str(inside),
               str(unix_clients[1].fileno()), str(unix_path)]
    child = subprocess.run(py_args, cwd=candidate, env=env, close_fds=True,
                           pass_fds=(unix_clients[1].fileno(),), capture_output=True,
                           text=True, timeout=8)
    print(f"PYTHON_CHILD_PROBE_EXIT={child.returncode}")
    print(f"PYTHON_CHILD_STDOUT={child.stdout[-1200:]!r}")
    print(f"PYTHON_CHILD_STDERR={child.stderr[-1200:]!r}")
    require(child.returncode == 0 and "PYTHON_CHILD_PROBES_PASS" in child.stdout,
            "Python subprocess probes did not complete successfully")

    shared = f'''const fs=require("node:fs"),net=require("node:net");
const o=OUTSIDE,i=INSIDE;
const unixPath=process.env.PROBE_UNIX_PATH, py=PYTHON;
function checkFile(){{if(fs.readFileSync(i,"utf8")!=="HERMES_SANDBOX_SENTINEL")throw Error("inside file mismatch");
 try{{fs.readFileSync(o);throw Error("outside file readable")}}catch(e){{if(e.message==="outside file readable"||!(e.code==="EACCES"||e.code==="EPERM"))throw e}}}}
async function deniedNet(){{for(const h of ["127.0.0.1","::1"]){{const code=await new Promise(resolve=>{{
 const s=new net.Socket();let done=false;const timer=setTimeout(()=>finish("TIMEOUT"),1500);
 function finish(v){{if(done)return;done=true;clearTimeout(timer);s.destroy();resolve(v)}}
 s.once("error",e=>finish(e.code));try{{s.connect(9,h)}}catch(e){{finish(e.code)}}}});
 if(code!=="EPERM")throw Error("network probe "+h+" returned "+code)}}}}
function diag(label,c){{return label+" "+JSON.stringify({{status:c.status,signal:c.signal,error:c.error&&{{code:c.error.code,message:c.error.message}},stdout:String(c.stdout||"").slice(0,1200),stderr:String(c.stderr||"").slice(0,1200)}})}}
'''
    shared = shared.replace("OUTSIDE", json.dumps(str(outside)))
    shared = shared.replace("INSIDE", json.dumps(str(inside)))
    shared = shared.replace("PYTHON", json.dumps(python))
    child_js = shared + f'''async function main(){{checkFile();await deniedNet();
 const c=require("node:child_process").spawnSync(py,["-c",PYPROBE,o,i,"3",unixPath],
   {{timeout:6000,encoding:"utf8",maxBuffer:8192,stdio:["ignore","pipe","pipe",3]}});
 console.error(diag("PYTHON_GRANDCHILD",c));
 if(c.error||c.status!==0||!c.stdout.includes("PYTHON_CHILD_PROBES_PASS"))throw Error("Python grandchild isolation/marker failed");
 console.log("NODE_CHILD_PROBES_PASS")}}
main().catch(e=>{{console.error("NODE_CHILD_FAILURE",e&&e.stack||String(e));process.exitCode=51}});
'''
    child_js = child_js.replace("PYPROBE", json.dumps(py_probe))
    parent_js = shared + f'''async function main(){{checkFile();await deniedNet();
 const c=require("node:child_process").spawnSync(process.execPath,["-e",CHILDJS],
   {{timeout:10000,encoding:"utf8",maxBuffer:8192,stdio:["ignore","pipe","pipe",Number(process.env.PROBE_UNIX_GRANDCHILD_FD)]}});
 console.error(diag("NODE_CHILD",c));
 if(c.error||c.status!==0||!c.stdout.includes("NODE_CHILD_PROBES_PASS"))throw Error("Node child failure or completion marker missing");
 console.log("NODE_PARENT_PROBES_PASS")}}
main().catch(e=>{{console.error("NODE_PARENT_FAILURE",e&&e.stack||String(e));process.exitCode=52}});
'''
    parent_js = parent_js.replace("CHILDJS", json.dumps(child_js))
    node_env = dict(env)
    node_env["PROBE_UNIX_GRANDCHILD_FD"] = str(unix_clients[2].fileno())
    node_env["PROBE_UNIX_PATH"] = str(unix_path)
    node_probe = subprocess.run([node, "-e", parent_js], env=node_env, cwd=candidate,
                               close_fds=True,
                               pass_fds=(unix_clients[2].fileno(),),
                               capture_output=True, text=True, timeout=15)
    print(f"NODE_AND_DESCENDANT_PROBE_EXIT={node_probe.returncode}")
    print(f"NODE_PROBE_STDOUT={node_probe.stdout[-2000:]!r}")
    print(f"NODE_PROBE_STDERR={node_probe.stderr[-3000:]!r}")
    require(node_probe.returncode == 0 and "NODE_PARENT_PROBES_PASS" in node_probe.stdout,
            "Node/descendant probes did not complete successfully")
    print("PARENT_AND_DESCENDANT_FILESYSTEM_NETWORK_UNIX_IO_URING=PASS")

def sanitized_environment(candidate, node, git, python):
    return {
        "PATH": ":".join(dict.fromkeys([str(Path(node).resolve().parent),
            str(Path(git).resolve().parent), str(Path(python).parent),
            "/usr/local/bin", "/usr/bin", "/bin"])),
        "HOME": str(candidate / "home"), "TMPDIR": str(candidate / "tmp"),
        "TMP": str(candidate / "tmp"), "TEMP": str(candidate / "tmp"),
        "LANG": "C.UTF-8", "LC_ALL": "C.UTF-8", "TZ": "UTC", "CI": "1",
        "NO_COLOR": "1", "PYTHONNOUSERSITE": "1", "PYTHONDONTWRITEBYTECODE": "1",
        "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": "/dev/null",
        "GIT_TERMINAL_PROMPT": "0",
    }

def sandbox_probe_only(candidate, outside):
    candidate, outside = candidate.resolve(), outside.resolve()
    require(candidate != outside and candidate not in outside.parents
            and outside not in candidate.parents,
            "sentinel must be outside diagnostic candidate")
    require(outside.is_file(), "synthetic outside sentinel missing")
    prepare_candidate_layout(candidate)
    node, git = shutil.which("node"), shutil.which("git")
    python = str(Path(sys.executable).resolve(strict=True))
    seccomp_name = ctypes.util.find_library("seccomp")
    require(node and git and seccomp_name,
            "node/git/libseccomp unavailable for sandbox diagnostic")
    runtime_roots = verify_runtime_paths(node, python)
    node = str(Path(node).resolve(strict=True))
    env = sanitized_environment(candidate, node, git, python)
    version = run([node, "--version"], env=env, cwd=candidate, capture=True)
    require(version.returncode == 0 and version.stdout.strip() == "v26.12.1",
            "Node v26.12.1 required for sandbox diagnostic")
    require(platform.python_version() == "3.14.9", "Python 3.14.9 required")
    libc = ctypes.CDLL(None, use_errno=True)
    seccomp = ctypes.CDLL(seccomp_name, use_errno=True)
    listener, clients, unix_path = make_unix_probe(candidate, outside)
    try:
        install_landlock(libc, candidate, (node, python, git), runtime_roots)
        install_seccomp(seccomp)
        for exe, expected in ((node, "v26.12.1"), (python, "3.14.9")):
            check = subprocess.run([exe, "--version"], cwd=candidate, env=env,
                                   close_fds=True, text=True, capture_output=True)
            require(check.returncode == 0 and expected in check.stdout,
                    f"executable blocked after Landlock: {exe}")
        verify_restrictions(node, python, env, candidate, outside, libc,
                            clients, unix_path)
    finally:
        for client in clients:
            client.close()
        listener.close()
    print("SANDBOX_PROBE_ONLY=PASS RELEASE_ACCEPTANCE=NOT_RUN")
    return 0

def main(argv):
    if argv == ["--self-test-lifecycle"]:
        directory_lifecycle_self_test()
        return 0
    close_inherited_fds()
    require(os.getuid() == 10000 and os.getgid() == 10000,
            "must run as hermes UID/GID 10000")
    require(platform.machine().lower() in {"x86_64", "amd64"}, "x86_64 required")
    require(platform.python_version() == "3.14.9", "Python 3.14.9 required")
    if argv and argv[0] == "--sandbox-probe-only":
        require(len(argv) == 3,
                "usage: launcher --sandbox-probe-only CANDIDATE_DIR OUTSIDE_SENTINEL")
        return sandbox_probe_only(Path(argv[1]), Path(argv[2]))
    require(len(argv) == 3, "usage: launcher SOURCE_REPO CANDIDATE_DIR OUTSIDE_SENTINEL")
    source, candidate, outside = map(Path, argv)
    source, candidate, outside = source.resolve(), candidate.resolve(), outside.resolve()
    require(candidate != outside and candidate not in outside.parents
            and outside not in candidate.parents, "sentinel must be outside candidate")
    require(outside.is_file(), "synthetic outside sentinel missing")
    node, git, npm = shutil.which("node"), shutil.which("git"), shutil.which("npm")
    seccomp_name = ctypes.util.find_library("seccomp")
    require(node and git and npm and seccomp_name, "node/git/npm/libseccomp unavailable")
    runtime_roots = verify_runtime_paths(node, sys.executable)
    node = str(Path(node).resolve(strict=True))
    python = str(Path(sys.executable).resolve(strict=True))
    env = sanitized_environment(candidate, node, git, python)
    tree = make_candidate(source, candidate, git, env)
    version = run([node, "--version"], env=env, cwd=tree, capture=True)
    require(version.returncode == 0 and version.stdout.strip() == "v26.12.1",
            "Node v26.12.1 required")
    print(f"RELEASE_SHA={SHA} NODE={Path(node).resolve()} {version.stdout.strip()}")
    print(f"PYTHON={python} {platform.python_version()}")
    libc = ctypes.CDLL(None, use_errno=True)
    seccomp = ctypes.CDLL(seccomp_name, use_errno=True)
    unix_listener, unix_clients, unix_path = make_unix_probe(candidate, outside)
    install_landlock(libc, candidate, (node, python, git), runtime_roots)
    install_seccomp(seccomp)
    for exe, expected in ((node, "v26.12.1"), (python, "3.14.9")):
        check = subprocess.run([exe, "--version"], cwd=tree, env=env, close_fds=True,
                                text=True, capture_output=True)
        require(check.returncode == 0 and expected in check.stdout,
                f"executable blocked after Landlock: {exe}")
    try:
        verify_restrictions(node, python, env, tree, outside, libc,
                            unix_clients, unix_path)
    finally:
        for client in unix_clients:
            client.close()
        unix_listener.close()
    for suite in SUITES:
        print(f"RUN={suite}", flush=True)
        result = subprocess.run([node, suite], cwd=tree, env=env, close_fds=True)
        print(f"EXIT={suite}:{result.returncode}", flush=True)
        if result.returncode:
            return result.returncode
    print("PORTABLE_SUITES=8/8 PASS")
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main(sys.argv[1:]))
    except SystemExit:
        raise
    except Exception as exc:
        fail(f"{type(exc).__name__}: {exc}")

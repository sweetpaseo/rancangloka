import fs from 'node:fs';

const xmlPath = 'C:/Users/Fanto/AppData/Local/Syncthing/config.xml';
let xml = fs.readFileSync(xmlPath, 'utf8');

const folderRegex = /<folder id="default"[\s\S]*?<\/folder>/;
const newFolder = `    <folder id="rancangloka-shared-memory" label="RancangLoka Shared Memory" path="E:\\antigravity\\rancangloka\\rancangloka-astro\\docs\\shared-memory" type="sendreceive" rescanIntervalS="3600" fsWatcherEnabled="true" fsWatcherDelayS="10" fsWatcherTimeoutS="0" ignorePerms="false" autoNormalize="true">
        <filesystemType>basic</filesystemType>
        <device id="JBG6XNP-ACXH7RK-AY3E53H-5STW47P-DP3UBHS-X324HQB-YQ6N6MT-BCQSGAD" introducedBy="">
            <encryptionPassword></encryptionPassword>
        </device>
        <minDiskFree unit="%">1</minDiskFree>
        <versioning type="simple">
            <param key="keep" val="5"/>
            <cleanupIntervalS>3600</cleanupIntervalS>
            <fsPath></fsPath>
            <fsType>basic</fsType>
        </versioning>
        <copiers>0</copiers>
        <pullerMaxPendingKiB>0</pullerMaxPendingKiB>
        <hashers>0</hashers>
        <order>random</order>
        <ignoreDelete>false</ignoreDelete>
        <scanProgressIntervalS>0</scanProgressIntervalS>
        <pullerPauseS>0</pullerPauseS>
        <maxConflicts>10</maxConflicts>
        <disableSparseFiles>false</disableSparseFiles>
        <disableTempIndexes>false</disableTempIndexes>
        <paused>false</paused>
        <weakHashThresholdPct>25</weakHashThresholdPct>
        <markerName>.stfolder</markerName>
        <copyOwnershipFromParent>false</copyOwnershipFromParent>
        <modTimeWindowS>0</modTimeWindowS>
        <maxConcurrentWrites>2</maxConcurrentWrites>
        <disableFsync>false</disableFsync>
        <blockPullOrder>standard</blockPullOrder>
        <copyRangeMethod>standard</copyRangeMethod>
        <caseSensitiveFS>false</caseSensitiveFS>
        <junctionsAsDirs>false</junctionsAsDirs>
        <syncOwnership>false</syncOwnership>
        <sendOwnership>false</sendOwnership>
        <syncXattrs>false</syncXattrs>
        <sendXattrs>false</sendXattrs>
        <xattrFilter>
            <maxSingleEntrySize>1024</maxSingleEntrySize>
            <maxTotalSize>4096</maxTotalSize>
        </xattrFilter>
    </folder>`;

if (folderRegex.test(xml)) {
  xml = xml.replace(folderRegex, newFolder);
} else if (!xml.includes('rancangloka-shared-memory')) {
  xml = xml.replace('</configuration>', `${newFolder}\n</configuration>`);
}

xml = xml.replace('<startBrowser>true</startBrowser>', '<startBrowser>false</startBrowser>');

fs.writeFileSync(xmlPath, xml, 'utf8');
console.log('Successfully updated Syncthing config.xml');

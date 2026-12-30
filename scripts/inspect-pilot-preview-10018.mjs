async function test() {
  const url = 'https://rancangloka-staging.chandrajoyko.workers.dev/admin/preview/memilih-waterproofing-dak-beton-rumah-bocor?preview_token=eyJ2IjoxLCJ0eXBlIjoicmVhZGVyX3ByZXZpZXciLCJzbHVnIjoibWVtaWxpaC13YXRlcnByb29maW5nLWRhay1iZXRvbi1ydW1haC1ib2NvciIsImFydGljbGVfaWQiOjEwMDE4LCJpYXQiOjE3OTU0MjA4MTcsImV4cCI6MTc5NTUwNzIxNywic2NvcGUiOiJyZWFkX29ubHkifQ.WQbG8brYzF6Tvhh7MVmeWjhhoMuyXRW23GOXlODxGbA';
  const res = await fetch(url);
  const html = await res.text();
  const m = html.indexOf('<header');
  const end = html.indexOf('</header>', m);
  if (m !== -1) {
    console.log(html.substring(m, end + 9));
  } else {
    console.log('No header found');
  }
}
test();

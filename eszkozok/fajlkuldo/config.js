// HGWS Fájlküldő – hálózati beállítások.
// A fájlok mindig közvetlenül a két böngésző között mennek (WebRTC). A STUN csak a saját nyilvános cím kiderítéséhez kell.
export const STUN = [{ urls: 'stun:stun.l.google.com:19302' }];

// TURN-szerver (nem kötelező). Akkor kell, ha a két eszköz nem tud közvetlenül kapcsolódni (szigorú NAT, céges tűzfal, egyes mobilhálózatok),
// és ez teszi lehetővé az „IP-cím elrejtése” opciót is. A TURN csak továbbítja a (DTLS-sel titkosított) adatot, olvasni nem tudja.
// Példa:
//   export const TURN = [{ urls: ['turn:turn.pelda.hu:3478?transport=udp', 'turns:turn.pelda.hu:5349'], username: 'felhasznalo', credential: 'jelszo' }];
export const TURN = [];

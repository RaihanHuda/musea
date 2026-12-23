"""End-to-end HTTP tests. All writes use a disposable database and local-only server."""
import json
import os
import pathlib
import socket
import subprocess
import tempfile
import time

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Client:
    def __init__(self, name):
        self.jar = str(pathlib.Path(temp) / (name + '.cookies'))
        self.data()

    def request(self, op, args=None, expected=200, file=None):
        cmd = ['curl', '-sS', '-b', self.jar, '-c', self.jar, '-w', '\n%{http_code}']
        if args is not None:
            cmd += ['-X','POST','-H','X-CSRF: ' + self.token]
            for k, v in args.items():
                cmd += ['--form-string', f'{k}={v}']
            if file:
                cmd += ['-F', 'photo=@' + str(ROOT / file)]
        raw = subprocess.check_output(cmd + [url + op], text=True)
        text, status = raw.rsplit('\n', 1)
        assert int(status) == expected, (op, status, expected, text[:180])
        return json.loads(text)

    def data(self):
        result = self.request('data')
        self.token = result['token']
        return result

    def post(self, op, expected=200, file=None, **args):
        result = self.request(op, args, expected, file)
        if op in ('register','login','demo','logout'):
            self.data()
        return result

    def rental(self, pk):
        return next(r for r in self.data()['requests'] if r['id']==pk)

    def move(self, pk, action, expected=200):
        p = self.rental(pk)
        self.post('progress', expected, id=pk, revision=p['revision'], action=action, note='Contoh ' + action)


def test():
    cafe, artist, other = Client('cafe'), Client('artist'), Client('other')
    public = other.data()
    assert len(public["items"]) == 28 and len(public["exhibitions"]) == 21 and not public['me']
    assert all('email' not in u and 'password_hash' not in u for u in public['people'])
    other.token = 'invalid'
    other.post('demo', 403, id=1)
    other.data()
    other.post('save', 401, id=1, value=1)
    cafe.post('demo', id=5)
    artist.post('demo', id=1)
    assert cafe.data()['me']['role']=='kafe'
    start = public['today']
    terms = dict(art=7, room=8, months=2, start=start, rotate=1, piece1=1,
                 rate=260000, delivery='kurir', shipping=50000, payer='kafe',
                 installer='kafe', commission=10, care='Hindari air', note='Jam 08.00', consent=1)
    cafe.post('propose',422, **dict(terms,piece1=2))
    artist.post('propose',422, **dict(terms,piece1=7))
    artist.post('propose',422, **dict(terms,rate=0))
    pk = cafe.post('propose',**terms)['id']
    artist.post('propose',409, **terms)
    cafe.post('respond',403, id=pk,revision=1,state='diterima',consent=1)
    artist.post('counter',id=pk,revision=1,**dict(terms,rate=250000))
    cafe.post('respond',409,id=pk,revision=1,state='diterima',consent=1)
    conflict = artist.post('propose', **dict(terms,art=6,rotate=0))['id']
    cafe.post('respond',id=pk,revision=2,state='diterima',consent=1)
    assert cafe.rental(conflict)['state']=='dibatalkan'
    assert len(other.data()['bookings'])==2
    assert len(artist.rental(pk)['events'])==3
    assert artist.rental(pk)['terms']['rent']==500000 and artist.rental(pk)['terms']['transport']==100000
    artist.post('status',409,id=1,status='arsip')
    artist.move(pk,'lokasi',403)
    cafe.move(pk,'lokasi')
    assert not other.data()['requests'] and 'Contoh lokasi' not in json.dumps(other.data())
    artist.move(pk,'tujuan')
    cafe.move(pk,'bayar')
    artist.move(pk,'lunas')
    cafe.move(pk,'mintabatal',403)
    for i in range(2):
        assert artist.rental(pk)['current_slot']==i
        artist.post('progress', id=pk, revision=artist.rental(pk)['revision'], action='kirim',
                    note='Karya terbungkus',tracking='Contoh-123',file='public/assets/seni3.webp')
        event = cafe.rental(pk)['events'][-1]
        assert event['tracking']=='Contoh-123' and event['image'].startswith('api.php?do=evidence')
        image_url=url.split('api.php')[0] + event['image']
        binary = subprocess.check_output(['curl','-sS','-b',cafe.jar,image_url])
        assert binary[:2]==bytes([255,216])
        assert subprocess.check_output(['curl','-sS','-b',other.jar,'-o',os.devnull,'-w','%{http_code}',image_url])==b'404'
        cafe.move(pk,'kendala')
        artist.move(pk,'pulih',403)
        cafe.move(pk,'terima',403)
        cafe.move(pk,'pulih')
        cafe.move(pk,'terima')
        cafe.move(pk,'pasang')
        assert len([b for b in other.data()['bookings'] if b['displayed']])==1
        cafe.move(pk,'kembali')
        artist.move(pk,'pulang')
    assert artist.rental(pk)['state']=='selesai' and not other.data()['bookings']
    pk = artist.post('propose', **dict(terms,rotate=0,months=1))['id']
    cafe.post('respond',id=pk,revision=1,state='diterima',consent=1)
    cafe.move(pk,'mintabatal')
    cafe.move(pk,'setujubatal',403)
    artist.move(pk,'setujubatal')
    assert cafe.rental(pk)['state']=='dibatalkan'
    print('OK - offers in both directions, negotiation, conflicts, privacy, delivery, two rotations, cancellation')
    account = dict(name='Studio Uji', city='Bogor', role='seniman', password='test-fixture-only', email='studio@example.invalid')
    other.post('register',**account)
    other.post('logout')
    assert not other.data()['me']
    other.post('login', email=account['email'], password=account['password'])
    other.post('save', id=7, value=1)
    assert other.data()['saved']==[7] and not cafe.data()['saved']
    listing = dict(id=0, title='Uji foto',category='Grafis', h=70,w=85, city='Bogor',start=start,
                   end=str(int(start[:4])+1)+'-12-31', tags='Blue, Abstrak', price=700000,rent=95000)
    other.post('listing',422,file='public/app.js',**listing)
    lid = other.post('listing',file='public/assets/seni2.webp',**listing)['id']
    assert any(o['id']==lid and o['photo'].startswith('api.php') for o in cafe.data()['items'])
    artist.post('status',403,id=lid,status='terjual')
    other.post('status',id=lid,status='arsip')
    assert all(o['id']!=lid for o in cafe.data()['items'])
    venue=dict(listing,title='Ruang kafe uji',category='Kafe',w=250,h=100,area='[0.5,0.4,0.6]',commission=8)
    wall_id = cafe.post('listing',file='public/assets/ruang1.webp',**venue)['id']
    assert any(o['id']==wall_id and o['kind']=='ruang' and o['area'][2]==0.6 for o in other.data()['items'])
    buyer, guest = Client('buyer'), Client('guest')
    buyer.post('register',**dict(account,role='pembeli',email='buyer@example.invalid'))
    bid = buyer.data()['me']['id']
    buyer.post('listing',403,**listing)
    buyer.post('propose',403,**terms)
    def order(client, action, revision, expected=200, **more):
        client.post('trade', expected, art=1, buyer=bid, action=action, revision=revision, **more)
    order(guest,'pesan',0,401,text='Halo')
    order(buyer,'pesan',0,text='PRIVATE CHAT')
    order(cafe,'pesan',0,403,text='salah akun')
    assert not cafe.data()['threads'] and not guest.data()['threads']
    assert artist.data()['threads'][0]['events'][0]['text']=='PRIVATE CHAT'
    for i, mode in enumerate(['custom','asli']):
        n = i*5
        order(buyer,'minta',n,mode=mode,method='kirim',text='Biru')
        order(artist,'tawar',n+1,amount=550000,text='Termasuk ongkir')
        order(buyer,'setuju',n+1,409,consent=1)
        order(buyer,'setuju',n+2,consent=1)
        if i:
            artist.post('status',409,id=1,status='arsip')
            cafe.post('propose',409,**terms)
        order(artist,'serah',n+3,consent=1,text='Tanda terima')
        order(buyer,'terima',n+4,consent=1)
        assert next(o for o in guest.data()['items'] if o['id']==1)['status']==('terjual' if i else 'tersedia')
    print('OK - buyer registration, role checks, private chat, versioned custom and original sales')
    print('OK - session, registration, bookmarks, upload, wall calibration, proof privacy, archive, access control')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as temp:
        with socket.socket() as s:
            s.bind(('127.0.0.1',0))
            address = '127.0.0.1:' + str(s.getsockname()[1])
        url = 'http://' + address + '/api.php?do='
        proc = subprocess.Popen([os.getenv('PHP_BIN','php'),'-d','upload_tmp_dir='+temp,'-d','display_errors=0','-S',address,'-t','public'], cwd=ROOT,
            env=dict(os.environ,MUSEA_DATA=temp,MUSEA_DEMO='1'), stderr=subprocess.DEVNULL)
        try:
            for _ in range(80):
                try:
                    with socket.create_connection(('127.0.0.1',int(address.split(':')[1])),.1):
                        break
                except OSError:
                    time.sleep(.05)
            test()
        finally:
            proc.terminate()
            proc.wait()

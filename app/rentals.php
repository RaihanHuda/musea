<?php
declare(strict_types=1);

// Hari terakhir bulan dipakai kalau tanggal yang sama tidak ada di bulan tujuan.
function afterMonths(string $day, int $months): DateTimeImmutable {
    $start = new DateTimeImmutable($day);
    $first = $start->modify('first day of this month')->modify("+$months months");
    $offset = min((int)$start->format('j'), (int)$first->format('t')) - 1;
    return $first->modify("+$offset days");
}

function rentalChoice(string $name, array $options): string {
    $value = field($name);
    if (!in_array($value, $options, true)) fail("Pilihan $name tidak tersedia.");
    return $value;
}

function logRental(int $id, ?int $user, string $action, string $note='', ?string $snapshot=null, int $slot=0): void {
    query('INSERT INTO rental_events (proposal,actor,action,note,terms,slot) VALUES (?,?,?,?,?,?)',
        [$id,$user,$action,$note,$snapshot,$slot]);
}

function loadRental(int $uid): array {
    $p = row('SELECT * FROM proposals WHERE id=? AND (sender=? OR recipient=?)', [number('id'),$uid,$uid]);
    if (!$p) fail('Pengajuan tidak ditemukan.',404);
    if ($p['revision'] !== number('revision')) fail('Ada perubahan. Muat ulang untuk melihat penawaran terbaru.',409);
    return $p;
}

function bookable(int $id, string $kind): array {
    $listing=row("SELECT l.*, u.name FROM listings l JOIN users u ON l.owner=u.id WHERE l.id=? AND l.kind=? AND l.status='tersedia'",[$id,$kind]);
    if (!$listing || reserved($id)) fail('Karya atau ruang sudah tidak tersedia.',409);
    return $listing;
}

function checkSlot(array $work, array $wall, string $start, string $end): void {
    if ($work['w']>$wall['w'] || $work['h']>$wall['h']) fail($work['title'].' melebihi ukuran dinding.');
    if ($start<max($work['available_from'],$wall['available_from'],date('Y-m-d')) ||
        $end>min($work['available_to'],$wall['available_to']) || $start>$end)
        fail("Periode $start hingga $end di luar jadwal yang tersedia.");
    $clash=row("SELECT p.id FROM proposals p JOIN rental_slots s ON s.proposal=p.id
        WHERE p.state='diterima' AND (s.art=? OR p.room=?) AND s.date_from<=? AND s.date_to>=?",
        [$work['id'],$wall['id'],$end,$start]);
    if ($clash) fail('Jadwal sewa bentrok dengan kesepakatan lain.',409);
}

// Pemeriksaan ini juga berlaku untuk karya kedua dan seterusnya dalam rotasi.
function listingInUse(int $id, bool $pending=false): bool {
    if (reserved($id)) return true;
    $states = $pending ? "('menunggu','diterima')" : "('diterima')";
    return (bool)row("SELECT 1 FROM proposals p JOIN rental_slots s ON s.proposal=p.id
        WHERE (s.art=? OR p.room=?) AND p.state IN $states",[$id,$id]);
}
function cancelWaiting(int $id, string $message): void {
    $change=query("UPDATE proposals SET state='dibatalkan',revision=revision+1 WHERE id=? AND state='menunggu'",[$id]);
    if ($change->rowCount()) logRental($id,null,'dibatalkan',$message);
}

function propose(int $uid, bool $counter=false): int {
    $prior = $counter ? loadRental($uid) : null;
    $art = bookable(number('art'),'karya');
    $room = bookable(number('room'),'ruang');
    if (!in_array($uid,[$art['owner'],$room['owner']],true)) fail('Gunakan karya atau ruang milikmu sendiri.',403);
    $target=$uid===$art['owner']?$room['owner']:$art['owner'];
    if ($prior) {
        if ($prior['recipient']!==$uid || $prior['state']!=='menunggu' || $prior['art']!==$art['id'] || $prior['room']!==$room['id'])
            fail('Hanya penerima yang bisa merevisi tawaran ini.',403);
    } elseif (row("SELECT id FROM proposals WHERE art=? AND room=? AND state='menunggu'",[$art['id'],$room['id']])) {
        fail('Ada tawaran untuk pasangan ini. Cek Studio untuk menanggapinya.',409);
    }
    $start=field('start',10);
    $date=DateTimeImmutable::createFromFormat('!Y-m-d',$start);
    if (!$date || $date->format('Y-m-d')!==$start || $start<date('Y-m-d')) fail('Periksa tanggal mulai sewa.');
    $months=number('months',1,12);
    $rotate=$months>1 && number('rotate',0,1)===1;
    $end=afterMonths($start,$months)->modify('-1 day')->format('Y-m-d');
    $slots=[];
    for ($i=0;$i<($rotate?$months:1);$i++) {
        $piece=$i===0?$art:bookable(number('piece'.$i),'karya');
        if ($piece['owner']!==$art['owner']) fail('Semua lukisan harus berasal dari seniman yang sama.');
        if (in_array($piece['id'],array_column($slots,'id'),true)) fail('Pilih karya yang berbeda untuk setiap rotasi.');
        $from=afterMonths($start,$i)->format('Y-m-d');
        $to=$rotate?afterMonths($start,$i+1)->modify('-1 day')->format('Y-m-d'):$end;
        checkSlot($piece,$room,$from,$to);
        $slots[]=['id'=>$piece['id'],'title'=>$piece['title'],'photo'=>$piece['photo'],'price'=>$piece['price'],
             'size'=>$piece['w'].' × '.$piece['h'].' cm','from'=>$from,'to'=>$to];
    }
    $rate=number('rate',1,999999999);
    $shipping=number('shipping',0,99999999);
    $payer=rentalChoice('payer',['kafe','seniman']);
    $terms=[
        'artist'=>$art['owner'],'artistName'=>$art['name'],'cafe'=>$room['owner'],'cafeName'=>$room['name'],
        'wall'=>$room['title'],'city'=>$room['city'],'rate'=>$rate,'months'=>$months,'slots'=>$slots,
        'rent'=>$rate*$months,'shipping'=>$shipping,'transport'=>$shipping*count($slots),'payer'=>$payer,
        'delivery'=>rentalChoice('delivery',['antar','ambil','kurir']),
        'installer'=>rentalChoice('installer',['kafe','seniman']),
        'commission'=>number('commission',0,100),'care'=>field('care',500),
        'note'=>field('note',500,false),'start'=>$start,'end'=>$end
    ];
    if (!number('consent',1,1)) fail('Konfirmasi rincian sewa.');
    $json=json_encode($terms,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    $values=[$uid,$target,$start,$end,$terms['commission'],$art['price'],$terms['note'],$json];
    if ($prior) {
        $id=$prior['id'];
        query('UPDATE proposals SET sender=?,recipient=?,date_from=?,date_to=?,commission=?,price=?,note=?,terms=?,revision=revision+1 WHERE id=?',[...$values,$id]);
        query('DELETE FROM rental_slots WHERE proposal=?',[$id]);
    } else {
        query('INSERT INTO proposals(sender,recipient,date_from,date_to,commission,price,note,terms,art,room) VALUES (?,?,?,?,?,?,?,?,?,?)',
            [...$values,$art['id'],$room['id']]);
        $id=(int)row('SELECT last_insert_rowid() AS id')['id'];
    }
    foreach ($slots as $i=>$slot) {
        query('INSERT INTO rental_slots VALUES (?,?,?,?,?)',[$id,$i,$slot['id'],$slot['from'],$slot['to']]);
    }
    logRental($id,$uid,$prior?'revisi':'diajukan',$terms['note'],$json);
    return $id;
}

function respond(int $uid): void {
    $p=loadRental($uid);
    $next=field('state');
    $id=$p['id'];
    $allowed=$p['recipient']===$uid?['diterima','ditolak']:['dibatalkan'];
    if ($p['state']!=='menunggu' || !in_array($next,$allowed,true)) fail('Tindakan tidak tersedia.',403);
    $stage='menunggu';
    if ($next==='diterima') {
        number('consent',1,1);
        $terms=json_decode($p['terms'],true);
        $room=bookable($p['room'],'ruang');
        foreach ($terms['slots'] as $s) {
            checkSlot(bookable($s['id'],'karya'),$room,$s['from'],$s['to']);
            $clashes=query("SELECT DISTINCT p.id FROM proposals p JOIN rental_slots x ON p.id=x.proposal
                WHERE p.id<>? AND p.state='menunggu' AND (x.art=? OR p.room=?) AND x.date_from<=? AND x.date_to>=?",
                [$id,$s['id'],$room['id'],$s['to'],$s['from']])->fetchAll(PDO::FETCH_COLUMN);
            foreach ($clashes as $clash) cancelWaiting($clash,'Ada sewa lain yang disetujui pada tanggal yang sama.');
        }
        $stage='lokasi';
    }
    query('UPDATE proposals SET state=?,stage=?,revision=revision+1 WHERE id=?',[$next,$stage,$id]);
    logRental($id,$uid,$next,field('note',500,false));
}

// Hanya kedua pihak yang dapat membuka linimasa. Pembayaran dan kurir diatur langsung.
function progressRental(int $uid): void {
    $p=loadRental($uid);
    if ($p['state']!=='diterima') fail('Kerja sama belum aktif.',409);
    $id=$p['id'];
    $stage=$p['stage'];
    $t=json_decode($p['terms'],true);
    $seq=$p['current_slot'];
    $act=field('action');
    $note=field('note',700);
    $state='diterima';
    $incident=$p['incident'];
    $cancel=$p['cancel_by'];
    $next=$stage;
    $current=$seq;
    if ($incident) {
        if ($act!=='pulih' || $incident!==$uid) fail('Pelapor perlu mencatat penyelesaian kendala.',403);
        $incident=null;
    } elseif ($cancel) {
        if ($cancel===$uid || !in_array($act,['setujubatal','lanjut'],true)) fail('Tunggu keputusan mitra.',403);
        if ($act==='setujubatal') $state='dibatalkan';
        $cancel=null;
    } elseif ($act==='kendala') {
        $incident=$uid;
    } elseif ($act==='mintabatal' && in_array($stage,['lokasi','tujuan','bayar'],true)) {
        $cancel=$uid;
    } else {
        $cafe=$t['cafe'];
        $artist=$t['artist'];
        $steps=[
            'lokasi'=>[$cafe,'tujuan'], 'tujuan'=>[$artist,'bayar'],
            'bayar'=>[$cafe,'lunas'], 'lunas'=>[$artist,'kirim'],
            'kirim'=>[$artist,'terima'], 'terima'=>[$cafe,'pasang'],
            'pasang'=>[$t['installer']==='kafe'?$cafe:$artist,'kembali'],
            'kembali'=>[$cafe,'pulang'], 'pulang'=>[$artist,'selesai']
        ];
        if (!isset($steps[$stage]) || $act!==$stage || $steps[$stage][0]!==$uid)
            fail('Langkah ini perlu dilakukan oleh pihak yang bertugas.',403);
        $next=$steps[$stage][1];
        if ($stage==='pulang') {
            if ($seq+1<count($t['slots'])) { $next='kirim'; $current++; }
            else $state='selesai';
        }
    }
    query('UPDATE proposals SET stage=?,state=?,current_slot=?,incident=?,cancel_by=?,revision=revision+1 WHERE id=?',
        [$next,$state,$current,$incident,$cancel,$id]);
    logRental($id,$uid,$act,$note,null,$seq);
    $event=(int)row('SELECT last_insert_rowid() AS id')['id'];
    $tracking=in_array($act,['kirim','kembali'],true)?field('tracking',100,false):'';
    $image=null;
    if (in_array($act,['kirim','terima','pasang','kembali','pulang','kendala','pulih'],true)
        && ($_FILES['photo']['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_NO_FILE) {
        $image=photo('',true);
    }
    if ($image || $tracking) query('UPDATE rental_events SET image=?,tracking=? WHERE id=?',[$image,$tracking,$event]);
}

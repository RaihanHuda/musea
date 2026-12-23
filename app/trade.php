<?php
declare(strict_types=1);

function installTrades(PDO $db, bool $demo): void {
    // Migrate the two-role constraint while preserving account IDs and existing logins.
    $sql=$db->query("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")->fetchColumn();
    if (!str_contains($sql, "'pembeli'")) {
        $definition=explode(';',file_get_contents(__DIR__.'/schema.sql'))[0];
        $db->exec(str_replace('IF NOT EXISTS users (','users_v6 (',$definition));
        $db->exec('INSERT INTO users_v6 SELECT * FROM users');
        $db->exec('DROP TABLE users; ALTER TABLE users_v6 RENAME TO users');
    }
    $db->exec("CREATE TABLE IF NOT EXISTS threads (
      art INTEGER NOT NULL REFERENCES listings(id),
      buyer INTEGER NOT NULL REFERENCES users(id),
      seller INTEGER NOT NULL REFERENCES users(id),
      held INTEGER NOT NULL CHECK (held IN (0,1)),
      details TEXT NOT NULL,
      PRIMARY KEY (art,buyer), CHECK (buyer<>seller)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS one_original ON threads(art) WHERE held=1;
    CREATE INDEX IF NOT EXISTS by_buyer ON threads(buyer);
    CREATE INDEX IF NOT EXISTS by_seller ON threads(seller);");
    if ($demo) $db->exec("INSERT OR IGNORE INTO users(id,name,email,role,city,demo)
        VALUES(90001,'Alya Putri','alyademo@example.invalid','pembeli','Bandung',1)");
    if ($db->query('PRAGMA foreign_key_check')->fetch()) throw new RuntimeException('Periksa relasi data akun.');
    $db->exec('PRAGMA user_version=6');
}

function reserved(int $id): bool {
    return (bool)row('SELECT 1 FROM threads WHERE art=? AND held=1',[$id]);
}

function trade(int $uid): array {
    $id=number('art'); $buyer=number('buyer'); $action=field('action');
    $text=field('text',1200,false);
    $art=row("SELECT l.*, u.name FROM listings l JOIN users u ON l.owner=u.id WHERE l.id=? AND l.kind='karya'",[$id]);
    $seller=$art['owner']??0;
    if (!$seller || $buyer===$seller || !in_array($uid,[$buyer,$seller],true)) fail('Percakapan tidak tersedia.',403);
    $selling=$uid===$seller;
    $existing=row('SELECT details FROM threads WHERE art=? AND buyer=?',[$id,$buyer]);
    if ($existing) {
        $t=json_decode($existing['details'],true,512,JSON_THROW_ON_ERROR);
        if ($t['seller']!==$seller) fail('Percakapan tidak tersedia.',403);
    } else {
        if ($selling || $art['status']==='arsip' || !in_array($action,['pesan','minta'],true)) fail('Percakapan tidak tersedia.',403);
        $t=['art'=>$id,'buyer'=>$buyer,'seller'=>$seller,'title'=>$art['title'],'buyerName'=>account($uid)['name'],
            'sellerName'=>$art['name'],'phase'=>'chat','revision'=>0,'events'=>[]];
    }
    if ($action!=='pesan' && $t['revision']!==number('revision',0)) fail('Pesanan sudah berubah. Muat ulang percakapan.',409);
    $phase=$t['phase'];
    $summary=[];
    $available=$art['status']==='tersedia';
    $original=($t['mode']??'')==='asli';
    switch ($action) {
        case 'pesan':
            if ($text==='') fail('Tulis pesan terlebih dahulu.');
            break;
        case 'minta':
            if ($selling || !in_array($phase,['chat','batal','ditolak','selesai']) || !$available) fail('Permintaan tidak tersedia.',409);
            $mode=field('mode'); $method=field('method');
            if (!in_array($mode,['asli','custom']) || !in_array($method,['kirim','ambil'])) fail('Pilih jenis pesanan dan pengiriman.');
            if ($mode==='custom' && $text==='') fail('Ceritakan perubahan yang kamu inginkan.');
            if ($mode==='asli' && reserved($id)) fail('Karya sudah dipesan.',409);
            $summary=['mode'=>$mode,'method'=>$method,'price'=>$art['price']];
            $t=array_merge($t,$summary,['phase'=>'diminta','brief'=>$text,'amount'=>0,'quote'=>'']);
            break;
        case 'tawar':
            if (!$selling || !in_array($phase,['diminta','ditawarkan']) || !$available || $text==='') fail('Penawaran tidak sesuai.');
            $summary['amount']=$t['amount']=number('amount',1,99999999999);
            $t['quote']=$text; $t['phase']='ditawarkan';
            break;
        case 'setuju':
            if ($selling || $phase!=='ditawarkan' || !$available) fail('Penawaran tidak tersedia.',409);
            number('consent',1,1);
            if ($original && listingInUse($id)) fail('Karya sedang disewa atau sudah dipesan.',409);
            $t['phase']='disepakati';
            break;
        case 'batal':
        case 'ditolak':
            if (!in_array($phase,['diminta','ditawarkan','disepakati']) || $text===''
              || ($action==='batal' ? ($selling && $phase!=='disepakati') : (!$selling || $phase==='disepakati'))) fail('Pembatalan tidak sesuai.');
            $t['phase']=$action;
            break;
        case 'serah':
            if (!$selling || $phase!=='disepakati' || $text==='') fail('Lengkapi rincian serah terima.');
            number('consent',1,1);
            $t['phase']='diserahkan';
            break;
        case 'terima':
            if ($selling || $phase!=='diserahkan') fail('Konfirmasi belum tersedia.');
            number('consent',1,1);
            if ($original) {
                query("UPDATE listings SET status='terjual' WHERE id=?",[$id]);
                $waiting=query("SELECT DISTINCT p.id FROM proposals p JOIN rental_slots s ON p.id=s.proposal
                    WHERE s.art=? AND p.state='menunggu'",[$id])->fetchAll(PDO::FETCH_COLUMN);
                foreach ($waiting as $entry) cancelWaiting($entry,'Karya sudah terjual.');
            }
            $t['phase']='selesai';
            break;
        default: fail('Perintah tidak sesuai.');
    }
    if ($action!=='pesan') $t['revision']++;
    $t['events'][]=['by'=>$uid,'at'=>gmdate('c'),'action'=>$action,'text'=>$text]+$summary;
    $held=(int)(($t['mode']??'')==='asli' && in_array($t['phase'],['disepakati','diserahkan']));
    query('INSERT INTO threads(art,buyer,seller,held,details) VALUES(?,?,?,?,?)
         ON CONFLICT(art,buyer) DO UPDATE SET held=excluded.held,details=excluded.details',
         [$id,$buyer,$seller,$held,json_encode($t,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
    return ['art'=>$id,'buyer'=>$buyer];
}

<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Jakarta');
ini_set('display_errors','0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=UTF-8');

function fail(string $reason, int $status=422): never {
    throw new DomainException($reason, $status);
}
function sendJson($value): never {
    echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
function query(string $sql, array $params=[]): PDOStatement {
    global $db;
    $stmt=$db->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}
function row(string $sql, array $params=[]): array {
    return query($sql,$params)->fetch() ?: [];
}
function field(string $name,int $limit=100,bool $required=true): string {
    $value=$_POST[$name]??'';
    if(!is_string($value)) fail('Format isian tidak sesuai.');
    $value=trim($value);
    if($required && $value==='') fail('Lengkapi kolom wajib.');
    if(!mb_check_encoding($value,'UTF-8') || mb_strlen($value)>$limit) fail("Panjang $name maksimal $limit karakter.");
    return $value;
}
function number(string $field,int $min=1,int $max=2147483647): int {
    $v=filter_var($_POST[$field]??'', FILTER_VALIDATE_INT);
    if($v===false||$v<$min||$v>$max) fail("Nilai $field harus antara $min dan $max.");
    return $v;
}
function dates(): array {
    $range=[field('start',10),field('end',10)];
    foreach($range as $v) {
        $d=DateTimeImmutable::createFromFormat('!Y-m-d',$v);
        if(!$d||$d->format('Y-m-d')!==$v) fail('Tanggal tidak valid.');
    }
    if($range[1]<$range[0]||$range[1]<date('Y-m-d'))fail('Periksa kembali periode pameran.');
    return $range;
}
function contact(): string {
    $v=field('contact',150,false);
    if($v!=='' && !filter_var($v,FILTER_VALIDATE_EMAIL) && !preg_match('/^\+?[0-9]{9,15}$/D',$v)) fail('Masukkan email publik atau nomor WhatsApp lengkap.');
    return $v;
}
function photo(string $old='', bool $private=false): string {
    global $dir,$newFile;
    $f=$_FILES['photo']??null;
    if(!$f||$f['error']===UPLOAD_ERR_NO_FILE) {
        if(!$old)fail('Pilih foto terlebih dahulu.');
        return $old;
    }
    if($f['error']!==UPLOAD_ERR_OK || $f['size']>6291456 || !is_uploaded_file($f['tmp_name']))fail('Foto maksimal 6 MB.');
    $size=@getimagesize($f['tmp_name']);
    if(!$size||!in_array($size[2],[IMAGETYPE_PNG,IMAGETYPE_JPEG,IMAGETYPE_WEBP],true)||$size[0]*$size[1]>16000000)fail('Gunakan JPG, PNG, atau WebP hingga 16 megapiksel.');
    $src=@imagecreatefromstring(file_get_contents($f['tmp_name']));
    if(!$src)fail('Foto tidak terbaca.');
    $scale=min(1,1800/max($size[0],$size[1]));
    $w=max(1,(int)round($scale*$size[0]));$h=max(1,(int)round($scale*$size[1]));
    $dst=imagecreatetruecolor($w,$h);
    imagefill($dst,0,0,imagecolorallocate($dst,255,255,255));
    imagecopyresampled($dst,$src,0,0,0,0,$w,$h,$size[0],$size[1]);
    $filename=bin2hex(random_bytes(16)).'.jpg';
    $folder=$private?'evidence':'photos';
    $newFile="$dir/$folder/$filename";
    if(!imagejpeg($dst,$newFile,89))fail('Foto gagal disimpan.',500);
    return $private?$filename:'api.php?do=photo&name='.$filename;
}
function saveListing(int $uid,string $role): int {
    $isArt=$role==='seniman';
    $id=number('id',0);
    $old=$id?row('SELECT * FROM listings WHERE id=? AND owner=?',[$id,$uid]):[];
    if($id&&!$old)fail('Entri tidak ditemukan.',404);
    if($id && listingInUse($id,true))
        fail('Selesaikan pengajuan yang masih berjalan sebelum mengubah data.',409);
    [$start,$end]=dates();
    $tags=array_values(array_unique(array_filter(array_map('trim',explode(',',field('tags',300))))));
    if(!$tags||count($tags)>10)fail('Tambahkan 1 sampai 10 tag.');
    foreach($tags as $tag)if(mb_strlen($tag)>30)fail('Setiap tag maksimal 30 karakter.');
    $area=null;
    if(!$isArt){
        $vals=json_decode(field('area',128),true);
        if(!is_array($vals)||count($vals)!==3||count(array_filter($vals,'is_numeric'))!==3) fail('Tandai ruang pada foto.');
        [$x,$y,$width]=array_map('floatval',array_values($vals));
        if($width<=0||$width>1||$x<$width/2-.001||$x>1-$width/2+.001||$y<0||$y>1)fail('Posisi area tidak sesuai foto.');
        $area=json_encode([$x,$y,$width]);
    }
    $values=[
        'title'=>field('title',80),'category'=>field('category',40),'description'=>field('description',1000,false),
        'city'=>field('city',60),'w'=>number('w',1,2000),'h'=>number('h',1,2000),'tags'=>json_encode($tags),
        'rent'=>number('rent',1,999999999),'price'=>$isArt?number('price',0,99999999999):0,'commission'=>$isArt?0:number('commission',0,100),
        'available_from'=>$start,'available_to'=>$end,'area'=>$area,'photo'=>photo($old['photo']??'')
    ];
    if($id){
        $columns=implode('=?,',array_keys($values));
        query("UPDATE listings SET $columns=? WHERE id=?",[...array_values($values),$id]);
        return $id;
    }
    $values['owner']=$uid;
    $values['kind']=$isArt?'karya':'ruang';
    $names=implode(',',array_keys($values));
    $marks=implode(',',array_fill(0,count($values),'?'));
    query("INSERT INTO listings ($names) VALUES ($marks)",array_values($values));
    return (int)row('SELECT last_insert_rowid() AS id')['id'];
}
function account(int $uid): array {
    return row('SELECT id,role,name,city,contact,bio,demo FROM users WHERE id=?',[$uid]);
}
function signIn(int $uid): void {
    session_regenerate_id(true);
    $_SESSION=['uid'=>$uid,'token'=>bin2hex(random_bytes(24))];
}
function catalog(int $uid, bool $demo): array {
    $items=query("SELECT l.*, u.name, u.demo FROM listings l JOIN users u ON l.owner=u.id WHERE l.status<>'arsip' OR l.owner=? OR l.id IN (SELECT s.art FROM proposals p JOIN rental_slots s ON p.id=s.proposal WHERE p.sender=? OR p.recipient=? UNION SELECT room FROM proposals WHERE sender=? OR recipient=?) ORDER BY l.id DESC",[$uid,$uid,$uid,$uid,$uid])->fetchAll();
    $holds=query('SELECT art FROM threads WHERE held=1')->fetchAll(PDO::FETCH_COLUMN);
    $threads=$uid?query('SELECT details FROM threads WHERE buyer=? OR seller=?',[$uid,$uid])->fetchAll(PDO::FETCH_COLUMN):[];
    foreach($items as &$v){
        if(in_array($v['id'],$holds,true)) $v['status']='dipesan';
        $v['tags']=json_decode($v['tags'],true);
        $v['area']=$v['area']?json_decode($v['area'],true):null;
    }
    $requests=$uid?query('SELECT * FROM proposals WHERE sender=? OR recipient=? ORDER BY id DESC',[$uid,$uid])->fetchAll():[];
    $byId=[];
    if ($requests) {
        $events=query("SELECT e.* FROM rental_events e JOIN proposals p ON e.proposal=p.id
            WHERE p.sender=? OR p.recipient=? ORDER BY e.id",[$uid,$uid])->fetchAll();
        foreach ($events as $event) {
            if ($event['terms']) $event['terms']=json_decode($event['terms'],true);
            $event['image']=$event['image']?'api.php?do=evidence&id='.$event['id']:null;
            $byId[$event['proposal']][]=$event;
        }
        foreach ($requests as &$request) {
            $request['terms']=json_decode($request['terms'],true);
            $request['events']=$byId[$request['id']]??[];
        }
    }
    return [
      'me'=>$uid?account($uid):null,'demo'=>$demo,'token'=>$_SESSION['token'],'today'=>date('Y-m-d'),
      'people'=>query("SELECT id,name,city,role,bio,contact,demo FROM users WHERE id IN (SELECT owner FROM listings WHERE status<>'arsip') OR id=?",[$uid])->fetchAll(),
      'items'=>$items,
      "exhibitions"=>publicExhibitions($items),
      'bookings'=>query("SELECT s.art,p.room,s.date_from,s.date_to,CASE WHEN p.stage='kembali' AND p.current_slot=s.seq THEN 1 ELSE 0 END AS displayed FROM rental_slots s JOIN proposals p ON p.id=s.proposal WHERE p.state='diterima'")->fetchAll(),
      'requests'=>$requests,
      'threads'=>array_map(fn($s)=>json_decode($s,true,512,JSON_THROW_ON_ERROR),$threads),
      'saved'=>$uid?query("SELECT listing FROM saved WHERE owner=?",[$uid])->fetchAll(PDO::FETCH_COLUMN):[]
    ];
}

function publicExhibitions(array $list): array {
    $history=query("SELECT s.art,p.room,a.title,u.name AS artist,v.name AS venue,r.city,r.category,
        date(i.at, '+7 hours') installed, date(e.at, '+7 hours') removed
        FROM rental_events i JOIN proposals p ON p.id=i.proposal
        JOIN rental_slots s ON s.proposal=p.id AND i.slot=s.seq
        JOIN listings a ON s.art=a.id JOIN users u ON u.id=a.owner
        JOIN listings r ON p.room=r.id JOIN users v ON v.id=r.owner
        LEFT JOIN rental_events e ON e.proposal=p.id AND e.slot=s.seq AND e.action='kembali'
        WHERE i.action='pasang'")->fetchAll();
    $map=[];
    foreach($list as $o)if($o['demo'])$map[$o['photo']]=$o;
    foreach(json_decode(file_get_contents(__DIR__.'/exhibitions.json'),true,512,JSON_THROW_ON_ERROR) as [$a,$r,$from,$to]){
        $art=$map["assets/seni$a.webp"]??null;
        $venue=$map["assets/ruang$r.webp"]??null;
        if(!$art||!$venue)continue;
        $history[]=['art'=>$art['id'],'room'=>$venue['id'],'title'=>$art['title'],'artist'=>$art['name'],'venue'=>$venue['name'],
          'category'=>$venue['category'],'city'=>$venue['city'],'installed'=>$from,'removed'=>$to,'sample'=>true];
    }
    return $history;
}

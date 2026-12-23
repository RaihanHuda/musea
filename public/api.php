<?php
declare(strict_types=1);
require __DIR__.'/../app/core.php';
require __DIR__.'/../app/seed.php';
require __DIR__.'/../app/rentals.php';
require __DIR__.'/../app/trade.php';
$dir=getenv('MUSEA_DATA')?:dirname(__DIR__).'/data';
$op=$_GET['do']??'data';
$demo=getenv('MUSEA_DEMO')==='1' && in_array($_SERVER['REMOTE_ADDR'],['127.0.0.1','::1'],true);
$newFile=null;
try {
    if($op==='photo'){
        $file=$_GET['name']??'';
        if(!is_string($file)||!preg_match('/^[a-f0-9]{32}\.jpg$/D',$file)||!is_file("$dir/photos/$file"))fail('Foto tidak ditemukan.',404);
        header('Content-Type: image/jpeg');
        header('Cache-Control: public, max-age=86400');
        readfile("$dir/photos/$file");exit;
    }
    foreach (['photos', 'sessions', 'evidence'] as $folder) {
        $path = "$dir/$folder";
        if (!is_dir($path) && !@mkdir($path, 0700, true) && !is_dir($path)) {
            throw new RuntimeException("Tidak dapat membuat folder $folder");
        }
    }
    session_save_path("$dir/sessions");
    session_name('musea_session');
    ini_set('session.use_strict_mode','1');
    session_set_cookie_params(['httponly'=>true,'samesite'=>'Lax','secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off']);
    if (!session_start()) throw new RuntimeException('Sesi tidak dapat disimpan.');
    $_SESSION['token']??=bin2hex(random_bytes(24));
    $db=new PDO("sqlite:$dir/musea.sqlite",null,null,[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC
    ]);
    $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
    if($db->query("PRAGMA user_version")->fetchColumn()<6){
        $db->exec('PRAGMA foreign_keys=OFF; BEGIN IMMEDIATE');
        $transaction=true;
        if(!$db->query('PRAGMA user_version')->fetchColumn()){
            $db->exec(file_get_contents(__DIR__.'/../app/schema.sql'));
            if($demo)seed($db);
            $db->exec('PRAGMA user_version=1');
        }
        if($db->query('PRAGMA user_version')->fetchColumn()<2){
            $db->exec(file_get_contents(__DIR__.'/../app/rentals.sql'));
        }
        if ($db->query('PRAGMA user_version')->fetchColumn()<3) {
            $db->exec("ALTER TABLE rental_events ADD COLUMN image TEXT;
                ALTER TABLE rental_events ADD COLUMN tracking TEXT;
                PRAGMA user_version=3;");
        }
        if ($db->query("PRAGMA user_version")->fetchColumn()<4) {
            extendCollection($db);
            $db->exec("PRAGMA user_version=4");
        }
        if ($db->query("PRAGMA user_version")->fetchColumn()<5) {
            seedVenues($db);
            $db->exec("PRAGMA user_version=5");
        }
        if ($db->query("PRAGMA user_version")->fetchColumn()<6) installTrades($db,$demo);
        $db->exec('COMMIT; PRAGMA foreign_keys=ON');
        $transaction=false;
    }
    $uid=$_SESSION['uid']??0;
    $person=$uid?account($uid):null;
    if($uid&&(!$person||($person['demo']&&!$demo))){signIn(0);$uid=0;$person=null;}
    if ($op==='evidence') {
        $event=row("SELECT image FROM rental_events e JOIN proposals p ON e.proposal=p.id
             WHERE e.id=? AND (p.recipient=? OR p.sender=?)",[(int)($_GET['id']??0),$uid,$uid]);
        $file=$event['image']??'';
        if (!$uid || !$file || !is_file("$dir/evidence/$file")) fail('Bukti tidak tersedia.',404);
        header('Content-Type: image/jpeg');
        header('Cache-Control: private, no-store');
        readfile("$dir/evidence/$file");
        exit;
    }
    $today=date('Y-m-d');
    // Elapsed time is not proof that a physical painting was returned.
    foreach(query("SELECT id FROM proposals WHERE state='menunggu' AND date_from<?",[$today])->fetchAll(PDO::FETCH_COLUMN) as $expired){
        cancelWaiting($expired,'Tanggal mulai terlewat sebelum disetujui.');
    }
    if($op==='data')sendJson(catalog($uid,$demo));
    if($_SERVER['REQUEST_METHOD']!=='POST')fail('Gunakan POST.',405);
    if(!hash_equals($_SESSION['token'],$_SERVER['HTTP_X_CSRF']??''))fail('Sesi berubah. Muat ulang halaman.',403);
    if(!$person && !in_array($op,['login','register','demo'],true))fail('Masuk lagi untuk melanjutkan.',401);
    $db->exec('BEGIN IMMEDIATE');$transaction=true;
    if (($person['role']??'')==='pembeli' && in_array($op,['listing','status','propose','counter','progress','respond'],true))
        fail('Perlu akun seniman atau pemilik tempat.',403);
    $result=[];
    switch($op){
      case 'register':
      case 'login':
        $email=strtolower(field('email',150));
        if(!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Alamat email tidak valid.');
        $pass=$_POST['password']??'';
        if(!is_string($pass)||strlen($pass)<8||strlen($pass)>72)fail('Gunakan kata sandi 8–72 karakter.');
        $user=row('SELECT id,password_hash FROM users WHERE email=?',[$email]);
        if($op==='login'){
            if(empty($user['password_hash'])||!password_verify($pass,$user['password_hash']))fail('Periksa kembali email dan kata sandi.',401);
            signIn($user['id']);
        }else{
            if($user)fail('Email sudah terdaftar. Silakan masuk.',409);
            $role=field('role',16);
            if(!in_array($role,['seniman','kafe','pembeli'],true))fail('Pilih peran.');
            query('INSERT INTO users(name,email,password_hash,role,city,contact) VALUES(?,?,?,?,?,?)',
                [field('name',70),$email,password_hash($pass,PASSWORD_DEFAULT),$role,field('city',60),contact()]);
            signIn((int)$db->lastInsertId());
        }
        break;
      case 'demo':
        if(!$demo) fail('Mode demo hanya tersedia di laptop.',403);
        $id=number('id');
        if(!row('SELECT id FROM users WHERE id=? AND demo=1',[$id]))fail('Akun demo tidak ada.');
        signIn($id);break;
      case 'logout':signIn(0);break;
      case 'profile':
        query('UPDATE users SET name=?,city=?,bio=?,contact=? WHERE id=?',[field('name',70),field('city',60),field('bio',600,false),contact(),$uid]);break;
      case 'trade':$result=trade($uid);break;
      case 'listing':
        $result['id']=saveListing($uid,$person['role']);break;
      case 'status':
        $id=number('id');$status=field('status');
        $old=row('SELECT * FROM listings WHERE owner=? AND id=?',[$uid,$id]);
        if(!$old || !in_array($status,['terjual','arsip','tersedia'],true) || ($status==='terjual'&&$old['kind']!=='karya'))fail('Permintaan tidak sesuai.',403);
        if(reserved($id))fail('Selesaikan pesanan sebelum mengubah status.',409);
        if(listingInUse($id))fail('Pastikan semua karya sudah dikembalikan sebelum mengubah status.',409);
        if($status!=='tersedia'){
            $waiting=query("SELECT DISTINCT p.id FROM proposals p JOIN rental_slots s ON p.id=s.proposal
                WHERE (s.art=? OR p.room=?) AND p.state='menunggu'",[$id,$id])->fetchAll(PDO::FETCH_COLUMN);
            foreach($waiting as $entry) cancelWaiting($entry,'Salah satu karya atau ruang sudah tidak tersedia.');
        }
        query('UPDATE listings SET status=? WHERE id=?',[$status,$id]);break;
      case 'save':
        $id=number('id');
        if(!row('SELECT id FROM listings WHERE id=?',[$id]))fail('Entri sudah tidak ada.',404);
        if(number('value',0,1))query('INSERT OR IGNORE INTO saved(owner,listing) VALUES(?,?)',[$uid,$id]);
        else query('DELETE FROM saved WHERE owner=? AND listing=?',[$uid,$id]);break;
      case 'propose':
      case 'counter':$result['id']=propose($uid,$op==='counter');break;
      case 'progress':progressRental($uid);break;
      case 'respond':respond($uid);break;
      default:fail('Fitur tidak ditemukan.',404);
    }
    $db->exec('COMMIT');$transaction=false;
    sendJson(['ok'=>true]+$result);
} catch(Throwable $e) {
    if(!empty($transaction))$db->exec('ROLLBACK');
    if(isset($newFile)&&is_file($newFile))unlink($newFile);
    if($e instanceof DomainException){
        http_response_code($e->getCode());sendJson(['error'=>$e->getMessage()]);
    }
    error_log($e->getMessage());http_response_code(500);
    sendJson(['error'=>'Server belum bisa memproses data. Periksa koneksi atau penyimpanan.']);
}

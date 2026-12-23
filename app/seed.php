<?php
// Karya dan profil fiktif untuk mencoba alur aplikasi.
function seed(PDO $db): void {
    $people = [
        ['Nala Pratiwi','Jakarta Selatan','Lukisan lanskap yang berawal dari perjalanan saya mengunjungi keluarga di Bali.'],
        ['Bima Arga','Bandung','Cat akrilik dan tinta di atas linen. Saya suka membiarkan bekas kuas tetap terlihat.'],
        ['Ratri Ayu','Yogyakarta','Saya melukis orang-orang yang saya temui di rumah, pasar, dan warung.'],
        ['Tio Adi','Jakarta Barat','Fotografi pesisir dan kehidupan di antara dua pasang air laut.'],
        ['Kopi Sela','Jakarta Selatan','Kedai dengan bangku hijau panjang dan cahaya sore. Pemasangan bisa dilakukan sebelum kedai buka.'],
        ['Teras Pagi','Bandung','Kafe kecil dengan dinding putih dan meja kayu. Kami menyukai karya dengan sapuan warna yang kuat.'],
        ['Ruang Seduh','Jakarta Barat','Kedai kopi dengan furnitur rotan dan koleksi buku lama.'],
        ['Rumah Sore','Yogyakarta','Restoran keluarga dengan dinding terakota dan kursi dekat jendela.']
    ];
    $insert=$db->prepare("INSERT INTO users(id,name,email,role,city,bio,demo) VALUES(?,?,?,?,?,?,1)");
    foreach($people as $i=>[$name,$city,$bio]){
        $insert->execute([$i+1,$name,"contoh$i@example.invalid",$i<4?'seniman':'kafe',$city,$bio]);
    }
    $works=[
        [1,'Pagi di Tegallalang','Cat minyak',80,80,1850000,'Hijau,Alam,Lanskap,Tropis','Pondok kecil di sela sawah. Kabut tipis masih menutup sebagian lereng saat matahari menyentuh daun padi.'],
        [2,'Arus Biru','Akrilik',90,90,2400000,'Biru,Abstrak,Minimalis,Modern','Saya menarik kuas lebar dari sudut bawah kanvas. Garis tinta tipis menyusuri sisa warna biru di atas linen.'],
        [3,'Jendela Jingga','Cat minyak',70,70,1650000,'Potret,Jingga,Hangat,Tropis','Seseorang menunggu di meja makan. Di sampingnya, buah jeruk dan daun monstera menangkap terang dari jendela.'],
        [4,'Sebelum Berlayar','Fotografi',65,65,950000,'Monokrom,Laut,Minimalis,Tenang','Tiga perahu menunggu kabut pagi surut sebelum berangkat ke laut. Cetak pigmen di atas kertas katun.'],
        [3,'Kamboja di Halaman','Kolase',55,55,1200000,'Botani,Merah muda,Tropis,Hijau','Potongan kertas berwarna mengikuti susunan daun dan bunga di halaman rumah nenek.'],
        [1,'Pasang Sore','Cat minyak',105,105,2850000,'Biru,Laut,Alam,Lanskap','Sore hari di tepi pantai. Kuas pendek dan pisau palet membentuk garis-garis putih di ujung ombak.'],
        [1,'Menjelang Pulang','Cat minyak',150,80,3750000,'Alam,Hangat,Hijau,Lanskap','Petak sawah di kaki gunung berubah keemasan beberapa menit sebelum matahari terbenam.']
    ];
    $rooms=[
        [5,'Dinding bangku panjang','Kafe',200,115,10,'Alam,Hijau,Lanskap,Hangat','Dinding di atas bangku utama. Bawa karya berbingkai dengan tali gantung.',[.545,.352,.663]],
        [6,'Meja dekat jendela','Kafe',170,105,12,'Minimalis,Biru,Modern,Abstrak','Cahaya alami sepanjang pagi. Tersedia rel gantung untuk satu karya.',[.574,.327,.55]],
        [7,'Sudut baca','Kedai kopi',180,110,10,'Monokrom,Tenang,Alam,Potret','Dinding hijau tua di sudut baca, di antara lampu gantung dan lemari.',[.5,.333,.643]],
        [8,'Ruang makan utama','Restoran',160,100,15,'Potret,Tropis,Jingga,Botani','Dinding di antara dua lampu rotan. Kami menyediakan pengait dan membantu pemasangan.',[.474,.339,.55]]
    ];
    $insert=$db->prepare("INSERT INTO listings(owner,kind,title,category,description,photo,city,w,h,tags,price,commission,available_from,available_to,area) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
    foreach(['karya'=>$works,'ruang'=>$rooms] as $kind=>$entries){
        foreach($entries as $i=>$r){
            [$who,$title,$cat,$w,$h,$cost,$tags,$desc]=$r;
            $art=$kind==='karya';
            $photo='assets/'.($art?'seni':'ruang').($i+1).'.webp';
            $insert->execute([$who,$kind,$title,$cat,$desc,$photo,$people[$who-1][1],$w,$h,json_encode(explode(',',$tags)),
                $art?$cost:0,$art?0:$cost,date('Y-m-d'),date('Y-m-d',strtotime('+12 months')),isset($r[8])?json_encode($r[8]):null]);
        }
    }
}

// Append to existing classroom databases without replacing uploads or changing old links.
function extendCollection(PDO $db): void {
    $works=json_decode(file_get_contents(__DIR__.'/collection.json'),true,512,JSON_THROW_ON_ERROR);
    $add=$db->prepare("INSERT INTO listings(owner,kind,title,category,description,photo,city,w,h,tags,price,rent,available_from,available_to)
        SELECT id,'karya',?,?,?,?,city,?,?,?,?,?,?,? FROM users WHERE id=? AND demo=1 AND role='seniman'");
    foreach ($works as $o) {
        $add->execute([$o['title'],$o['category'],$o['description'],$o['photo'],$o['w'],$o['h'],json_encode($o['tags']),
            $o['price'],$o['rent'],date('Y-m-d'),date('Y-m-d',strtotime('+12 months')),$o['owner']]);
    }
}

function seedVenues(PDO $db): void {
    if(!$db->query("SELECT 1 FROM users WHERE demo=1 LIMIT 1")->fetchColumn())return;
    $profile=$db->prepare("INSERT INTO users(name,email,role,city,bio,demo) VALUES(?,?,'kafe',?,?,1)");
    $listing=$db->prepare("INSERT INTO listings(owner,kind,title,category,description,photo,city,w,h,tags,rent,commission,available_from,available_to,area)
      VALUES(?,'ruang',?,?,?,?,?,?,?,?,?,?,?,?,?)");
    foreach(json_decode(file_get_contents(__DIR__.'/venues.json'),true,512,JSON_THROW_ON_ERROR) as $v){
        $profile->execute([$v['name'],'venue-'.$v['owner'].'@example.invalid',$v['city'],$v['description']]);
        $listing->execute([$db->lastInsertId(),$v['title'],$v['category'],$v['description'],$v['photo'],$v['city'],$v['w'],$v['h'],
          json_encode($v['tags']),$v['rent'],$v['commission'],date('Y-m-d'),date('Y-m-d',strtotime('+12 months')),json_encode($v['area'])]);
    }
}

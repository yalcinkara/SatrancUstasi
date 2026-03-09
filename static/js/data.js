const chessLessons = [
    {
        title: "Piyon",
        icon: "♟",
        description: "Satrancın ruhu. Sayıca çoklar ama hafife alınmamalılar.",
        fen: "8/8/8/8/8/3P4/8/8 w - - 0 1",
        solution: ["d4"],
        content: [
            "Piyonlar, satrançtaki en temel askerlerdir. İlk hamlede isterlerse iki kare birden ileri gidebilirler, ancak sonraki hamlelerde sadece tek kare ilerleyebilirler.",
            "Düşman taşlarını ise sadece çapraz olarak önlerindeyse 'yiyebilirler'.",
            "Özel kural: Bir piyon tahtanın en sonuna ulaşırsa, Vezir'e dönüşebilir. Buna 'Terfi' denir."
        ]
    },
    {
        title: "Kale",
        icon: "♜",
        description: "Düz hatların efendisi. Uzun menzilli ve güçlü.",
        fen: "8/8/8/4R3/8/8/8/8 w - - 0 1",
        solution: ["Re8", "Re1", "Ra5", "Rh5"],
        content: [
            "Kaleler yatay ve dikey doğrultuda istedikleri kadar kare boyunca hareket edebilirler.",
            "Kaleler oyun sonunda mat yapmak için çok güçlüdürler."
        ]
    },
    {
        title: "At",
        icon: "♞",
        description: "Engellerin üzerinden atlayabilen tek taş.",
        fen: "8/8/8/3N4/8/8/8/8 w - - 0 1",
        solution: ["Nb6", "Nc7", "Ne7", "Nf6", "Nf4", "Ne3", "Nc3", "Nb4"],
        content: [
            "Atlar 'L' şeklinde hareket eder: İki kare ileri, bir kare yana.",
            "Diğer taşların üzerinden atlayabilen tek taş At'tır."
        ]
    },
    {
        title: "Fil",
        icon: "♝",
        description: "Çaprazların hakimi.",
        fen: "8/8/8/4B3/8/8/8/8 w - - 0 1",
        solution: ["Ba1", "Bh8", "Bb8", "Bg1"],
        content: [
            "Filler çapraz doğrultuda istedikleri kadar gidebilirler. Her fil oyun boyunca sadece kendi rengindeki karelerde kalır."
        ]
    },
    {
        title: "Vezir",
        icon: "♛",
        description: "Tahtanın en güçlü taşı.",
        fen: "8/8/8/3Q4/8/8/8/8 w - - 0 1",
        solution: ["Qd8", "Qd1", "Qa5", "Qh5", "Qa8", "Qh1"],
        content: [
            "Vezir hem Kale hem de Filin güçlerini birleştirir. Hem yatay, hem dikey, hem de çapraz hareket edebilir."
        ]
    },
    {
        title: "Şah",
        icon: "♚",
        description: "Oyunun amacı. Onu koru, yoksa kaybedersin.",
        fen: "8/8/8/4K3/8/8/8/8 w - - 0 1",
        solution: ["Ke4", "Ke6", "Kd5", "Kf5", "Kd4", "Kf4", "Kd6", "Kf6"],
        content: [
            "Şah, her yöne sadece bir kare hareket edebilir.",
            "Şah'ın kaçacak yer kalmazsa 'Şah Mat' olur ve oyun biter."
        ]
    },
    {
        title: "Rok",
        icon: "🏰",
        description: "Şahı koruma altına almanın en hızlı yolu.",
        fen: "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1",
        solution: ["O-O", "O-O-O"],
        content: [
            "Rok, hem Şah'ı korumak hem de Kale'yi oyuna dahil etmek için yapılan özel bir hamledir.",
            "Kısa Rok: Şah iki kare sağa gider, sağdaki Kale yanına gelir.",
            "Uzun Rok: Şah iki kare sola gider, soldaki Kale yanına gelir.",
            "Kural: Rok yapabilmek için Şah ve ilgili Kale daha önce hiç hareket etmemiş olmalıdır."
        ]
    },
    {
        title: "Çoban Matı",
        icon: "⚔️",
        description: "Hızlı bir galibiyet için klasik bir başlangıç tuzağı.",
        fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1",
        solution: ["Qxf7#"],
        content: [
            "Çoban Matı, sadece 4 hamlede oyunun bitmesini sağlayabilen meşhur bir mat dizisidir.",
            "Vezir ve Filin f7 karesine (Şah'ın en zayıf noktası) odaklanmasıyla gerçekleşir.",
            "Savunma: Rakibiniz Veziri erkenden oyuna sokarsa dikkatli olun ve f7 karesini taşlarınızla savunun!"
        ]
    },
    {
        title: "En Passant",
        icon: "🏃",
        description: "Piyonların özel 'Geçerken Alma' kuralı.",
        fen: "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3",
        solution: ["exf6"],
        content: [
            "En Passant (Geçerken Alma), sadece piyonlara özel bir hamledir.",
            "Rakip piyon ilk hamlesinde 2 kare çıkıp sizin piyonunuzun yanına gelirse, onu sanki 1 kare çıkmış gibi çaprazdan yiyebilirsiniz.",
            "Bu hamle sadece rakip piyon 2 kare çıktığı 'o anki' hamlede yapılabilir."
        ]
    },
    {
        title: "Açmaz (Pin)",
        icon: "📌",
        description: "Değerli bir taşı korumak için hareket edemeyen taş.",
        fen: "4k3/8/8/4r3/8/8/4R3/4K3 w - - 0 1",
        solution: ["Rxe5+"],
        content: [
            "Bir taş, arkasındaki daha değerli bir taşın (örneğin Şah veya Vezir) yenilmesini önlemek için hareket edemiyorsa 'Açmazda' demektir.",
            "Tahtada Beyaz Kale, Siyah Kaleyi açmaza almış durumda. Siyah Kale oynarsa Şah boşta kalır (bu illegaldir)."
        ]
    },
    {
        title: "Çatal (Fork)",
        icon: "🍴",
        description: "Tek taşla iki taşı aynı anda tehdit etme.",
        fen: "4k3/8/3q4/8/5N2/3r4/8/4K3 w - - 0 1",
        solution: ["Nxd3", "Nxd6"],
        content: [
            "Çatal, bir taşın aynı anda rakibin iki veya daha fazla taşını tehdit etmesidir.",
            "Atlar, çatal atmak için en etkili taşlardır. Görseldeki At hem Veziri hem de Kaleyi istiyor!"
        ]
    },
    {
        title: "Şiş (Skewer)",
        icon: "🍢",
        description: "Değerli taş önde, değersiz taş arkada!",
        fen: "4k3/8/8/8/Q3r2k/8/8/4K3 w - - 0 1",
        solution: ["Qxe4+"],
        content: [
            "Şiş, açmazın tersidir. Daha değerli olan taş (Şah veya Vezir) öndedir ve kaçmak zorundadır, bu sırada arkadaki taş kaybedilir.",
            "Beyaz Vezir Şah çekiyor; Şah kaçınca arkadaki Kale boşta kalacak."
        ]
    },
    {
        title: "Pat (Stalemate)",
        icon: "🤝",
        description: "Sırası gelenin hamlesi yok ama şah da çekilmemiş.",
        fen: "k7/8/1K6/1Q6/8/8/8/8 w - - 0 1",
        solution: ["Qb6", "Kc6"],
        content: [
            "Pat, oyunun berabere bitmesine neden olur. Sırası gelen oyuncunun yapacak hiçbir yasal hamlesi yoktur ve Şah'ı tehdit altında (şah çekilmemiş) değildir.",
            "Özellikle çok üstünken rakibi pat etmemeye dikkat etmelisiniz!"
        ]
    },
    {
        title: "Açarak Şah",
        icon: "🔓",
        description: "Bir taşı oynatıp arkadaki taşla şah çekmek.",
        fen: "4k3/8/8/8/8/8/4R3/4K1B1 w - - 0 1",
        solution: ["Bf2+", "Be3+", "Bd4+", "Bc5+", "Bb6+", "Ba7+"],
        content: [
            "Açarak şah (Discovered Check), bir taşın yolundan çekilerek arkasındaki menzilli taşın Şah'ı tehdit etmesini sağlamaktır.",
            "Çok tehlikelidir çünkü yolundan çekilen taş aynı anda başka bir yeri de tehdit edebilir."
        ]
    },
    {
        title: "Çifte Şah",
        icon: "💥",
        description: "Aynı anda iki taşla birden şah çekme.",
        fen: "4k3/8/8/8/2B5/8/3R4/4K3 w - - 0 1",
        solution: ["Rd8+"],
        content: [
            "Çifte şah, rakibin hem açarak şaha hem de hamle yapan taşın şahına maruz kalmasıdır.",
            "Rakip bu durumda taşı yiyemez veya araya taş koyamaz; MUTLAKA Şah'ı kaçmak zorundadır."
        ]
    },
    {
        title: "Terfi (Promotion)",
        icon: "👑",
        description: "Piyonun büyük ödülü.",
        fen: "4k3/3P4/8/8/8/8/8/4K3 w - - 0 1",
        solution: ["d8=Q", "d8=R", "d8=B", "d8=N"],
        content: [
            "Piyon 8. yataya (karşı tarafın sonuna) ulaştığında Şah hariç herhangi bir taşa (genelde Vezir) dönüşebilir.",
            "Oyun sonunda bir piyonu terfi ettirmek genellikle galibiyeti getirir."
        ]
    },
    {
        title: "Arka Yatay Matı",
        icon: "🧱",
        description: "Kendi piyonlarının arasında sıkışan şah.",
        fen: "6kk/5ppp/8/8/8/8/8/3R2K1 w - - 0 1",
        solution: ["Rd8#"],
        content: [
            "Şah, kendi önündeki piyonlar yüzünden kaçacak yer bulamaz ve en arka sırada kale veya vezir tarafından mat edilir.",
            "Bunu önlemek için bazen piyonlardan birini sürüp şaha 'hava deliği' açmak gerekir."
        ]
    },
    {
        title: "Boğmaca Matı",
        icon: "💨",
        description: "Taşların arasında nefessiz kalan şah.",
        fen: "6nk/5ppp/8/8/8/8/5NPP/7K w - - 0 1",
        solution: ["Nh6#"],
        content: [
            "Şah'ın etrafı kendi taşlarıyla tamamen sarılıdır ve At tarafından mat edilir.",
            "Diğer taşlar araya giremediği veya şah bir yere kaçamadığı için 'boğulmuş' olur."
        ]
    },
    {
        title: "Açılış İlkeleri",
        icon: "🌱",
        description: "Oyunun ilk 10 hamlesinde yapılması gerekenler.",
        fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        solution: ["e4", "d4", "Nf3", "Nc3"],
        content: [
            "1. Merkezi kontrol et (e4 veya d4 sür).",
            "2. Hafif taşları (At ve Fil) geliştir.",
            "3. Şah güvenliğini sağla (Rok at).",
            "4. Aynı taşla iki kere oynama ve veziri erken çıkarma."
        ]
    },
    {
        title: "Gambit",
        icon: "💎",
        description: "Feda ederek kazanma sanatı.",
        fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1",
        solution: ["f4", "d4"],
        content: [
            "Gambit, oyunun açılışında gelişim üstünlüğü veya alan kazanmak için bilerek bir piyon (veya bazen taş) feda etmektir.",
            "Örnek: Şah Gambiti, Vezir Gambiti."
        ]
    },
    {
        title: "Zugzwang",
        icon: "😵",
        description: "Yapacak iyi hamlesi kalmama durumu.",
        fen: "8/8/k7/p7/P7/1K6/8/8 w - - 0 1",
        solution: ["Kc4"],
        content: [
            "Almanca bir terimdir. Sırası gelen oyuncunun yapacağı her hamle pozisyonunu daha da kötüleştirir.",
            "Eğer pas geçme hakkı olsaydı durumu düzelirdi ama satrançta hamle yapmak zorunludur."
        ]
    },
    {
        title: "Merkez Kontrolü",
        icon: "🎯",
        description: "Tahtanın kalbi: e4, d4, e5, d5 kareleri.",
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
        solution: ["d5", "e5"],
        content: [
            "Tahtanın merkezini kontrol eden oyuncu, taşlarını her yöne daha kolay mobilize edebilir.",
            "Merkezi kontrol etmek için piyonlarınızı merkeze yerleştirin ve taşlarınızla bu kareleri destekleyin."
        ]
    },
    {
        title: "Fianchetto",
        icon: "📐",
        description: "Filin kanattan geliştirilmesi.",
        fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPP1PP/RNBQKBNR w KQkq - 0 1",
        solution: ["g3", "b3"],
        content: [
            "Filin g2 veya b2 (siyah için g7 veya b7) karesine yerleşerek en uzun çaprazı kontrol etmesidir.",
            "Çok güçlü bir savunma ve uzun menzilli bir saldırı aracıdır."
        ]
    },
    {
        title: "Merdiven Matı",
        icon: "🪜",
        description: "İki ağır taşın işbirliğiyle yapılan sistematik mat.",
        fen: "k7/1R6/R7/8/8/8/8/4K3 w - - 0 1",
        solution: ["Ra8#"],
        content: [
            "Merdiven Matı, iki kale veya bir kale ve bir vezir kullanılarak yapılan en temel mat yöntemlerinden biridir.",
            "Taşlar sırayla rakip şahı tahtanın kenarına doğru iter, tıpkı merdiven basamaklarını çıkar gibi.",
            "Bir taş şahın kaçacağı hattı kapatırken, diğeri şah çekerek onu bir basamak daha geri iter."
        ]
    }
];

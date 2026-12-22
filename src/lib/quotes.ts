export interface LiteraryQuote {
  text: string;
  author: string;
  source?: string;
}

export const TURKISH_QUOTES: LiteraryQuote[] = [
  {
    text: 'Bir kitabı okurken geçen iki saat, ömrümün en huzurlu anlarıdır.',
    author: 'Sabahattin Ali',
  },
  {
    text: 'Dünyayı güzellik kurtaracak, bir insanı sevmekle başlayacak her şey.',
    author: 'Sait Faik Abasıyanık',
  },
  {
    text: 'Eğitimdir ki bir milleti ya özgür, bağımsız, şanlı, yüksek bir topluluk halinde yaşatır; ya da esaret ve sefalete terk eder.',
    author: 'Mustafa Kemal Atatürk',
  },
  {
    text: 'Okumak, iki ruh arasındaki en sessiz ve en derin konuşmadır.',
    author: 'Cemil Meriç',
  },
  {
    text: 'Her şeyin bir mevsimi vardır; sabırla bekleyen, doğru zamanda çiçek açar.',
    author: 'Yaşar Kemal',
  },
  {
    text: 'Bütün mesele, büyük küçük, ne yaparsan yap, onu bütün ruhunla yapmaktır.',
    author: 'Ahmet Hamdi Tanpınar',
  },
  {
    text: 'İnsan bazen bir kelimenin gölgesinde bile bütün bir ömrü dinlendirebilir.',
    author: 'Oğuz Atay',
  },
  {
    text: 'Küçük şeylere gereğinden çok önem verenler, elinden büyük iş gelmeyenlerdir.',
    author: 'Peyami Safa',
  },
  {
    text: 'Yaşamak bir ağaç gibi tek ve hür ve bir orman gibi kardeşçesine.',
    author: 'Nazım Hikmet',
  },
  {
    text: 'Gel, ne olursan ol yine gel. Bizim dergâhımız ümitsizlik dergâhı değildir.',
    author: 'Mevlana Celaleddin Rumi',
  },
  {
    text: 'İlim ilim bilmektir, ilim kendin bilmektir. Sen kendini bilmezsen, ya nice okumaktır.',
    author: 'Yunus Emre',
  },
  {
    text: 'Bana bir harf öğretenin kırk yıl kölesi olurum.',
    author: 'Türk Atasözü',
  },
  {
    text: 'Karanlıkta bile yıldızları görmeyi bilenler, yollarını hiçbir zaman kaybetmezler.',
    author: 'Reşat Nuri Güntekin',
  },
  {
    text: 'Umut, insanın yüreğinde taşıdığı en sönmez ışıktır.',
    author: 'Halide Edib Adıvar',
  },
  {
    text: 'Fikri hür, irfanı hür, vicdanı hür nesiller yetiştirmek en yüce görevdir.',
    author: 'Tevfik Fikret',
  },
  {
    text: 'Yaşamak şakaya gelmez, büyük bir ciddiyetle yaşayacaksın.',
    author: 'Nazım Hikmet',
  },
  {
    text: 'Güzel günler göreceğiz çocuklar, güneşli günler göreceğiz.',
    author: 'Nazım Hikmet',
  },
  {
    text: 'Okul, genç beyinlere insanlığa saygıyı, millet ve ülke sevgisini, bağımsızlık onurunu öğretir.',
    author: 'Mustafa Kemal Atatürk',
  },
  {
    text: 'İnsan, okuduğu kitaplar ve tanıdığı iyi kalpler kadar büyür.',
    author: 'Cemil Meriç',
  },
  {
    text: 'Kuşlar uçmak, çiçekler açmak, insanlar da öğrenmek ve sevmek için vardır.',
    author: 'Cahit Sıtkı Tarancı',
  },
  {
    text: 'Bir insanı anlamak istiyorsanız, onun sustuğu yerlere de kulak verin.',
    author: 'Sezai Karakoç',
  },
  {
    text: 'Düşüncenin sınırı yoktur; her yeni soru, yeni bir ufkun anahtarıdır.',
    author: 'Nurullah Ataç',
  },
  {
    text: 'Bir milletin gerçek zenginliği, yetiştirdiği bilinçli ve meraklı zihinlerdir.',
    author: 'Tarık Buğra',
  },
  {
    text: 'Sevgi, bilgi ve emek birleştiğinde aşılamayacak hiçbir engel kalmaz.',
    author: 'Aşık Veysel',
  },
  {
    text: 'Her kitap, başka bir insanın penceresinden dünyaya bakma cesaretidir.',
    author: 'Tomris Uyar',
  },
  {
    text: 'İnsan ne kadar çok öğrenirse, o kadar az bildiğini fark ederek alçakgönüllü olur.',
    author: 'Ahmet Hamdi Tanpınar',
  },
  {
    text: 'Yorulmak değil, vazgeçmektir insanı durduran.',
    author: 'Attila İlhan',
  },
  {
    text: 'Kelimeler doğru seçildiğinde bir cümle, bir insanın hayatını değiştirebilir.',
    author: 'Özdemir Asaf',
  },
  {
    text: 'İyi niyetle atılan en küçük adım, niyetsiz kalınan bin yıldan daha değerlidir.',
    author: 'Sabahattin Ali',
  },
  {
    text: 'Zaman geçer ama defterlerin kenarına düşülen güzel düşünceler kalır.',
    author: 'Orhan Veli Kanık',
  },
];

export function getRandomQuoteIndex(excludeIndex?: number): number {
  if (TURKISH_QUOTES.length <= 1) return 0;
  let next = Math.floor(Math.random() * TURKISH_QUOTES.length);
  if (excludeIndex !== undefined && next === excludeIndex) {
    next = (next + 1) % TURKISH_QUOTES.length;
  }
  return next;
}

// Pentru publicare adaugă un obiect la sfârșitul listei de mai jos.
// Exemplu de structură (nu copia "legacy" de la primele șase capitole).
// { id: 7, title: "...", date: "AAAA-LL-ZZ", description: "...",
//   folder: "images/chapter-7", pages: 17, thumb: "assets/thumbs/7.webp",
//   width: 1024, height: 1536, sizes: { "3": [1055, 1491] } }
// Imaginile din folder se numesc pg001.webp, pg002.webp etc.
// sizes este opțional și indică doar paginile cu dimensiuni diferite.
// Linkurile noi folosesc reader.html?c=7. Primele șase rămân la URL-urile lor.
const chapters = [
  {
    "id": 1,
    "title": "Before Chaos",
    "date": "2026-07-02",
    "description": "Matei vrea să învețe. Alex vrea să vadă meciul. La 12:15 se schimbă programul.",
    "folder": "images/chapter-1",
    "pages": 17,
    "thumb": "assets/thumbs/1.webp",
    "width": 1055,
    "height": 1491,
    "sizes": {
      "2": [1024, 1536],
      "3": [1024, 1536],
      "7": [1122, 1402],
      "8": [1103, 1426],
      "9": [1103, 1426],
      "10": [1103, 1426],
      "12": [1103, 1426],
      "15": [1103, 1426],
      "16": [1103, 1426],
      "17": [1024, 1536]
    },
    "legacy": true
  },
  {
    "id": 2,
    "title": "Destination-City Center",
    "date": "2026-07-09",
    "description": "Matei caută o scurtătură din Timișoara până în Craiova. Alex are de trecut de mobilă.",
    "folder": "images/chapter-2",
    "pages": 17,
    "thumb": "assets/thumbs/2.webp",
    "width": 1055,
    "height": 1491,
    "sizes": {
      "2": [1054, 1493],
      "5": [1122, 1402],
      "7": [1122, 1402],
      "10": [1024, 1536],
      "11": [1024, 1536],
      "12": [1024, 1536]
    },
    "legacy": true
  },
  {
    "id": 3,
    "title": "The Return of Cozonas",
    "date": "2026-12-19",
    "description": "Toate drumurile duc în centrul Craiovei. Unele trec pe la Ștefan.",
    "folder": "images/chapter-3",
    "pages": 17,
    "thumb": "assets/thumbs/3.webp",
    "width": 1055,
    "height": 1491,
    "sizes": {
      "2": [1039, 1513],
      "3": [1040, 1513],
      "4": [1039, 1513],
      "7": [1039, 1513],
      "11": [1039, 1513],
      "12": [1039, 1513],
      "13": [1039, 1513],
      "14": [1039, 1513],
      "15": [1039, 1513],
      "16": [1039, 1586],
      "17": [1039, 1513]
    },
    "legacy": true
  },
  {
    "id": 4,
    "title": "Seven Days to Cîrcea",
    "date": "2026-12-21",
    "description": "Cinci băieți, o capsulă și o provocare cu termen limită.",
    "folder": "images/chapter-4",
    "pages": 15,
    "thumb": "assets/thumbs/4.webp",
    "width": 1039,
    "height": 1513,
    "sizes": {
      "4": [1024, 1536],
      "5": [1024, 1536],
      "6": [1024, 1536],
      "7": [1024, 1536],
      "8": [1024, 1536],
      "9": [1024, 1536],
      "10": [1024, 1536],
      "11": [1024, 1536],
      "12": [1024, 1536],
      "13": [1024, 1536],
      "14": [1024, 1536],
      "15": [1008, 1561]
    },
    "legacy": true
  },
  {
    "id": 5,
    "title": "No Audience",
    "date": "2026-12-29",
    "description": "Un caiet, o rachetă desenată și o promisiune din clasa a IV-a.",
    "folder": "images/chapter-5",
    "pages": 17,
    "thumb": "assets/thumbs/5.webp",
    "width": 1024,
    "height": 1536,
    "legacy": true
  },
  {
    "id": 6,
    "title": "The Hidden Signal",
    "date": "2026-12-30",
    "description": "Matei vrea să caute cheia. Alin vrea întâi să lămurească povestea cu vulpea.",
    "folder": "images/chapter-6",
    "pages": 17,
    "thumb": "assets/thumbs/6.webp",
    "width": 1024,
    "height": 1536,
    "legacy": true
  },
  {
    "id": 7,
    "title": "All Roads Lead to Craiovita",
    "date": "2027-01-01",
    "description": "Alex și Grasa pornesc la drum cu mașina. Matei, Alie și Alin au trei minute până vine autobuzul.",
    "folder": "images/chapter-7",
    "pages": 17,
    "thumb": "assets/thumbs/7.webp",
    "width": 1024,
    "height": 1536
  },
  {
    "id": 8,
    "title": "From Ecchi Manga to Explosive Discoveries",
    "date": "2027-01-01",
    "description": "Matei își urmează instinctul prin Craiovița Nouă. Între timp, Marius începe să recunoască blocurile.",
    "folder": "images/chapter-8",
    "pages": 17,
    "thumb": "assets/thumbs/8.webp",
    "width": 1024,
    "height": 1536
  }
];

globalThis.fdmChapterIds = chapters.map(ch => ch.id);

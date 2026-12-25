// Approximate reference places across the 26 Andhra Pradesh districts.
// Coordinates, population and elevation are rounded public figures, not a survey.

export const AP_NOTE = "Approximate reference data: coordinates, population and elevation are rounded public figures, not a survey.";

const P = (id, name, mandal, district, category, lng, lat, pop, elev, note, aliases = []) => ({
  id, name, mandal, district, category, at: [lng, lat], pop, elev, note, aliases,
});

export const AP_DISTRICTS = [
  { id: "sklm-hq", name: "Srikakulam", hq: "Srikakulam", at: [83.8939, 18.2949], pop: 2190000 },
  { id: "pvm-hq", name: "Parvathipuram Manyam", hq: "Parvathipuram", at: [83.4279, 18.7832], pop: 925000 },
  { id: "vzm-hq", name: "Vizianagaram", hq: "Vizianagaram", at: [83.3980, 18.1139], pop: 1930000 },
  { id: "asr-hq", name: "Alluri Sitharama Raju", hq: "Paderu", at: [82.6634, 18.0797], pop: 954000 },
  { id: "vsp-hq", name: "Visakhapatnam", hq: "Visakhapatnam", at: [83.2185, 17.6868], pop: 1960000 },
  { id: "akp-hq", name: "Anakapalli", hq: "Anakapalli", at: [83.0035, 17.6890], pop: 1730000 },
  { id: "kkd-hq", name: "Kakinada", hq: "Kakinada", at: [82.2475, 16.9891], pop: 2090000 },
  { id: "kon-hq", name: "Dr. B.R. Ambedkar Konaseema", hq: "Amalapuram", at: [82.0033, 16.5777], pop: 1720000 },
  { id: "eg-hq", name: "East Godavari", hq: "Rajamahendravaram", at: [81.8040, 17.0005], pop: 1830000 },
  { id: "wg-hq", name: "West Godavari", hq: "Bhimavaram", at: [81.5212, 16.5449], pop: 1780000 },
  { id: "elr-hq", name: "Eluru", hq: "Eluru", at: [81.1154, 16.7104], pop: 2010000 },
  { id: "kri-hq", name: "Krishna", hq: "Machilipatnam", at: [81.1348, 16.1817], pop: 1740000 },
  { id: "ntr-hq", name: "NTR", hq: "Vijayawada", at: [80.6480, 16.5062], pop: 2220000 },
  { id: "gnt-hq", name: "Guntur", hq: "Guntur", at: [80.4365, 16.3067], pop: 2090000 },
  { id: "bpt-hq", name: "Bapatla", hq: "Bapatla", at: [80.4681, 15.9053], pop: 1590000 },
  { id: "pln-hq", name: "Palnadu", hq: "Narasaraopet", at: [80.0473, 16.2389], pop: 1550000 },
  { id: "prk-hq", name: "Prakasam", hq: "Ongole", at: [80.0499, 15.5059], pop: 1760000 },
  { id: "nlr-hq", name: "SPSR Nellore", hq: "Nellore", at: [79.9874, 14.4494], pop: 2470000 },
  { id: "knl-hq", name: "Kurnool", hq: "Kurnool", at: [78.0425, 15.8309], pop: 2280000 },
  { id: "ndl-hq", name: "Nandyal", hq: "Nandyal", at: [78.4807, 15.4736], pop: 1780000 },
  { id: "atp-hq", name: "Anantapur", hq: "Anantapur", at: [77.6065, 14.6783], pop: 2210000 },
  { id: "sss-hq", name: "Sri Sathya Sai", hq: "Puttaparthi", at: [77.8125, 14.1637], pop: 1840000 },
  { id: "ysr-hq", name: "YSR Kadapa", hq: "Kadapa", at: [78.8217, 14.4753], pop: 2060000 },
  { id: "amy-hq", name: "Annamayya", hq: "Rayachoti", at: [78.7510, 14.0555], pop: 1700000 },
  { id: "ctr-hq", name: "Chittoor", hq: "Chittoor", at: [79.0973, 13.2161], pop: 1870000 },
  { id: "tpt-hq", name: "Tirupati", hq: "Tirupati", at: [79.4232, 13.6316], pop: 2190000 },
];

export const AP_PLACES = [
  // District headquarters — all 26 reorganized districts
  P("sklm-hq", "Srikakulam", "Srikakulam", "Srikakulam", "District HQ", 83.8939, 18.2949, 148000, 12, "North coastal district headquarters on the Nagavali plain."),
  P("pvm-hq", "Parvathipuram", "Parvathipuram", "Parvathipuram Manyam", "District HQ", 83.4279, 18.7832, 58000, 112, "Headquarters of the Manyam tribal district in the Eastern Ghats foothills."),
  P("vzm-hq", "Vizianagaram", "Vizianagaram", "Vizianagaram", "District HQ", 83.3980, 18.1139, 229000, 66, "Historic fort town and headquarters of Vizianagaram district."),
  P("asr-hq", "Paderu", "Paderu", "Alluri Sitharama Raju", "District HQ", 82.6634, 18.0797, 18000, 904, "Agency headquarters of Alluri Sitharama Raju district in the Eastern Ghats."),
  P("vsp-hq", "Visakhapatnam", "Visakhapatnam", "Visakhapatnam", "District HQ", 83.2185, 17.6868, 1730000, 5, "Port city and headquarters of Visakhapatnam district."),
  P("akp-hq", "Anakapalli", "Anakapalle", "Anakapalli", "District HQ", 83.0035, 17.6890, 87000, 28, "Headquarters of Anakapalli district, inland from the Visakhapatnam coast."),
  P("kkd-hq", "Kakinada", "Kakinada", "Kakinada", "District HQ", 82.2475, 16.9891, 443000, 2, "Port headquarters of Kakinada district on the Godavari coast."),
  P("kon-hq", "Amalapuram", "Amalapuram", "Dr. B.R. Ambedkar Konaseema", "District HQ", 82.0033, 16.5777, 53000, 4, "Headquarters of Konaseema district in the Godavari delta."),
  P("eg-hq", "Rajamahendravaram", "Rajahmundry Urban", "East Godavari", "District HQ", 81.8040, 17.0005, 342000, 14, "Godavari river city and headquarters of East Godavari district.", ["Rajahmundry"]),
  P("wg-hq", "Bhimavaram", "Bhimavaram", "West Godavari", "District HQ", 81.5212, 16.5449, 146000, 6, "Headquarters of West Godavari district in the delta."),
  P("elr-hq", "Eluru", "Eluru", "Eluru", "District HQ", 81.1154, 16.7104, 218000, 22, "Headquarters of Eluru district between the Godavari and Krishna deltas."),
  P("kri-hq", "Machilipatnam", "Machilipatnam", "Krishna", "District HQ", 81.1348, 16.1817, 170000, 3, "Coastal headquarters of Krishna district.", ["Masulipatnam"]),
  P("ntr-hq", "Vijayawada", "Vijayawada Urban", "NTR", "District HQ", 80.6480, 16.5062, 1048000, 11, "Krishna river city and headquarters of NTR district."),
  P("gnt-hq", "Guntur", "Guntur", "Guntur", "District HQ", 80.4365, 16.3067, 670000, 30, "Headquarters of Guntur district on the coastal plain."),
  P("bpt-hq", "Bapatla", "Bapatla", "Bapatla", "District HQ", 80.4681, 15.9053, 71000, 5, "Coastal headquarters of Bapatla district."),
  P("pln-hq", "Narasaraopet", "Narasaraopet", "Palnadu", "District HQ", 80.0473, 16.2389, 117000, 54, "Headquarters of Palnadu district.", ["Narasaraopeta", "Narsaraopet"]),
  P("prk-hq", "Ongole", "Ongole", "Prakasam", "District HQ", 80.0499, 15.5059, 208000, 12, "Headquarters of Prakasam district. The 3D town map opens here."),
  P("nlr-hq", "Nellore", "Nellore", "SPSR Nellore", "District HQ", 79.9874, 14.4494, 558000, 18, "Penna river headquarters of SPSR Nellore district."),
  P("knl-hq", "Kurnool", "Kurnool", "Kurnool", "District HQ", 78.0425, 15.8309, 430000, 273, "Tungabhadra–Handri headquarters of Kurnool district."),
  P("ndl-hq", "Nandyal", "Nandyal", "Nandyal", "District HQ", 78.4807, 15.4736, 212000, 203, "Headquarters of Nandyal district at the edge of the Nallamala hills."),
  P("atp-hq", "Anantapur", "Anantapur", "Anantapur", "District HQ", 77.6065, 14.6783, 340000, 335, "Rayalaseema headquarters of Anantapur district.", ["Ananthapuramu", "Anantapuram"]),
  P("sss-hq", "Puttaparthi", "Puttaparthi", "Sri Sathya Sai", "District HQ", 77.8125, 14.1637, 32000, 475, "Headquarters of Sri Sathya Sai district.", ["Puttaparthi", "Puttaparthy"]),
  P("ysr-hq", "Kadapa", "Kadapa", "YSR Kadapa", "District HQ", 78.8217, 14.4753, 344000, 138, "Headquarters of YSR Kadapa district.", ["Cuddapah"]),
  P("amy-hq", "Rayachoti", "Rayachoti", "Annamayya", "District HQ", 78.7510, 14.0555, 91000, 387, "Headquarters of Annamayya district.", ["Rayachoty"]),
  P("ctr-hq", "Chittoor", "Chittoor", "Chittoor", "District HQ", 79.0973, 13.2161, 154000, 315, "Headquarters of Chittoor district."),
  P("tpt-hq", "Tirupati", "Tirupati Urban", "Tirupati", "District HQ", 79.4232, 13.6316, 287000, 162, "Headquarters of Tirupati district. The Tirumala showcase is a separate featured destination."),

  // Alluri Sitharama Raju and Visakhapatnam Agency
  P("araku", "Araku Valley", "Araku Valley", "Alluri Sitharama Raju", "Tribal / Agency", 82.8802, 18.3229, 18000, 911, "Coffee and tribal valley town in the northern Agency.", ["Araku"]),
  P("chintapalli", "Chintapalli", "Chintapalle", "Alluri Sitharama Raju", "Tribal / Agency", 82.3525, 17.8686, 14000, 840, "Agency mandal town on the Gudem–Lambasingi road."),
  P("maredumilli", "Maredumilli", "Maredumilli", "Alluri Sitharama Raju", "Tribal / Agency", 81.7145, 17.5970, 6000, 420, "Forest mandal headquarters in the Papikonda hills."),
  P("rampachodavaram", "Rampachodavaram", "Rampachodavaram", "Alluri Sitharama Raju", "Tribal / Agency", 81.7769, 17.4398, 12000, 180, "Agency town on the Godavari uplands."),
  P("lambasingi", "Lambasingi", "Chintapalle", "Alluri Sitharama Raju", "Tribal / Agency", 82.4931, 17.8189, 2500, 1000, "High Eastern Ghats village known for winter mist.", ["Lammasingi"]),
  P("gmadugula", "G. Madugula", "G.Madugula", "Alluri Sitharama Raju", "Tribal / Agency", 82.5356, 18.0134, 7000, 780, "Agency village also called Gangaraju Madugula.", ["Gangaraju Madugula", "G Madugula"]),
  P("pedabayalu", "Pedabayalu", "Peda Bayalu", "Alluri Sitharama Raju", "Tribal / Agency", 82.5883, 18.2864, 5000, 920, "Remote Agency mandal headquarters west of Araku."),
  P("munchingiput", "Munchingiput", "Munchingi Puttu", "Alluri Sitharama Raju", "Tribal / Agency", 82.5086, 18.3662, 4500, 980, "High Agency village near the Odisha border.", ["Munchingi Puttu", "Munchangiputtu"]),
  P("ananthagiri", "Ananthagiri", "Ananthagiri", "Alluri Sitharama Raju", "Tribal / Agency", 83.0071, 18.2339, 8000, 850, "Ghat village on the road from Visakhapatnam to Araku.", ["Anantagiri"]),
  P("hukumpeta", "Hukumpeta", "Hukumpeta", "Alluri Sitharama Raju", "Tribal / Agency", 82.6946, 18.1499, 6000, 890, "Agency mandal headquarters north of Paderu.", ["Hukkumpeta"]),
  P("dumbriguda", "Dumbriguda", "Dumbriguda", "Alluri Sitharama Raju", "Tribal / Agency", 82.7916, 18.2884, 5500, 900, "Coffee-belt Agency village between Araku and Paderu."),
  P("koyyuru", "Koyyuru", "Koyyuru", "Alluri Sitharama Raju", "Tribal / Agency", 82.2088, 17.6610, 7000, 310, "Agency mandal town toward the Sileru forests."),
  P("chintoor", "Chintoor", "Chintur", "Alluri Sitharama Raju", "Tribal / Agency", 81.3938, 17.7452, 9000, 70, "Godavari Agency town near the Telangana border.", ["Chinturu"]),
  P("kunavaram", "Kunavaram", "Kunavaram", "Alluri Sitharama Raju", "Tribal / Agency", 81.2534, 17.5754, 8000, 55, "River Agency village at the Sabari–Godavari confluence."),
  P("addateegala", "Addateegala", "Addateegala", "Alluri Sitharama Raju", "Tribal / Agency", 82.0244, 17.4797, 9000, 140, "Agency mandal headquarters in the Rampachodavaram division."),
  P("gangavaram-asr", "Gangavaram", "Gangavaram", "Alluri Sitharama Raju", "Tribal / Agency", 81.9125, 17.4105, 6000, 160, "Agency village in the Rampachodavaram division."),
  P("gudem", "Gudem Kotha Veedhi", "Gudem Kotha Veedhi", "Alluri Sitharama Raju", "Tribal / Agency", 82.2002, 17.8621, 5000, 760, "Remote Agency mandal headquarters in the Gudem hills.", ["Gudem"]),

  // Nallamala forest and remote Prakasam / Nandyal / Palnadu
  P("dornala", "Dornala", "Dornala", "Prakasam", "Nallamala Forest", 79.0941, 15.9076, 12000, 280, "Gateway village to Srisailam from the Prakasam side.", ["Doranala"]),
  P("srisailam", "Srisailam", "Srisailam", "Nandyal", "Nallamala Forest", 78.8727, 16.0738, 21000, 476, "Temple town in the Nallamala forest on the Krishna.", ["Srisailam Temple"]),
  P("sunnipenta", "Sunnipenta", "Srisailam", "Nandyal", "Nallamala Forest", 78.9090, 16.0772, 4000, 430, "Project township beside Srisailam dam.", ["Sundipenta"]),
  P("markapur", "Markapur", "Markapur", "Prakasam", "Remote Rural", 79.2699, 15.7407, 72000, 140, "Slate-town mandal headquarters west of Ongole."),
  P("yerragondapalem", "Yerragondapalem", "Yerragondapalem", "Prakasam", "Nallamala Forest", 79.3034, 16.0404, 14000, 210, "Forest-edge mandal town north of Markapur.", ["Erragondapalem"]),
  P("pullalacheruvu", "Pullalacheruvu", "Pullalacheruvu", "Prakasam", "Nallamala Forest", 79.4322, 16.1584, 11000, 190, "Northern Prakasam village toward the Nallamala foothills."),
  P("tripurantakam", "Tripurantakam", "Tripuranthakam", "Prakasam", "Remote Rural", 79.4567, 16.0014, 13000, 160, "Mandal town between Markapur and Darsi.", ["Tripuranthakam"]),
  P("giddalur", "Giddalur", "Giddalur", "Prakasam", "Remote Rural", 78.9265, 15.3784, 35000, 230, "Western Prakasam town on the Nallamala fringe."),
  P("cumbum", "Cumbum", "Cumbum", "Prakasam", "Remote Rural", 79.1148, 15.5862, 15000, 250, "Tank and forest-edge town in western Prakasam.", ["Cumbum Lake"]),
  P("bestavaripeta", "Bestavaripeta", "Bestawaripeta", "Prakasam", "Remote Rural", 79.1000, 15.5511, 12000, 240, "Mandal village near Cumbum.", ["Bestavarapeta"]),
  P("ardhaveedu", "Ardhaveedu", "Ardhaveedu", "Prakasam", "Nallamala Forest", 78.9604, 15.6768, 9000, 270, "Forest-edge mandal village west of Markapur.", ["Ardhaveedu", "Ardavidu"]),
  P("racherla", "Racherla", "Racherla", "Prakasam", "Remote Rural", 78.9655, 15.4631, 10000, 250, "Western Prakasam mandal village."),
  P("peddaraveedu", "Peddaraveedu", "Peda Araveedu", "Prakasam", "Remote Rural", 79.2231, 15.8144, 8000, 220, "Upland village west of Markapur.", ["Peda Araveedu"]),
  P("tarlupadu", "Tarlupadu", "Tarlupadu", "Prakasam", "Remote Rural", 79.2243, 15.6579, 9000, 200, "Mandal village south of Markapur."),
  P("kanigiri", "Kanigiri", "Kanigiri", "Prakasam", "Remote Rural", 79.5066, 15.4064, 37000, 90, "Southern Prakasam revenue town."),
  P("pamur", "Pamur", "Pamur", "Prakasam", "Remote Rural", 79.4138, 15.0944, 14000, 80, "Southern Prakasam mandal town.", ["Pamuru"]),
  P("chandrasekharapuram", "Chandrasekharapuram", "Chandra Sekhara Puram", "Prakasam", "Remote Rural", 79.2793, 15.1823, 8000, 110, "Remote southern Prakasam mandal village."),
  P("podili", "Podili", "Podili", "Prakasam", "Remote Rural", 79.6115, 15.6060, 28000, 70, "Inland Prakasam mandal town."),
  P("darsi", "Darsi", "Darsi", "Prakasam", "Remote Rural", 79.6777, 15.7695, 33000, 55, "Northern Prakasam market town."),
  P("donakonda", "Donakonda", "Donakonda", "Prakasam", "Remote Rural", 79.4854, 15.8377, 12000, 90, "Mandal town on the Guntur–Nandyal railway."),
  P("atmakur-ndl", "Atmakur", "Atmakur", "Nandyal", "Nallamala Forest", 78.5881, 15.8818, 36000, 230, "Nallamala-edge town on the Srisailam road."),
  P("velugodu", "Velugodu", "Velgode", "Nandyal", "Nallamala Forest", 78.5726, 15.7192, 14000, 220, "Forest-edge mandal town north of Nandyal.", ["Velgode"]),

  // Rayalaseema remote and rural
  P("lepakshi", "Lepakshi", "Lepakshi", "Sri Sathya Sai", "Remote Rural", 77.6097, 13.8032, 12000, 610, "Temple village near Hindupur."),
  P("penukonda", "Penukonda", "Penukonda", "Sri Sathya Sai", "Remote Rural", 77.5967, 14.0847, 27000, 590, "Historic fort town in Sri Sathya Sai district."),
  P("madakasira", "Madakasira", "Madakasira", "Sri Sathya Sai", "Remote Rural", 77.2726, 13.9405, 18000, 640, "Western Rayalaseema mandal town."),
  P("kalyandurg", "Kalyandurg", "Kalyandurg", "Anantapur", "Remote Rural", 77.1120, 14.5518, 32000, 540, "Western Anantapur mandal town."),
  P("rayadurg", "Rayadurg", "Rayadurg", "Anantapur", "Remote Rural", 76.8495, 14.7006, 62000, 530, "Fort town on the Karnataka border."),
  P("kadiri", "Kadiri", "Kadiri", "Sri Sathya Sai", "Remote Rural", 78.1611, 14.1082, 89000, 510, "Temple town in eastern Sri Sathya Sai district."),
  P("rolla", "Rolla", "Rolla", "Sri Sathya Sai", "Remote Rural", 77.1017, 13.8421, 7000, 680, "Remote western mandal village near the Karnataka border."),
  P("amarapuram", "Amarapuram", "Amarapuram", "Sri Sathya Sai", "Remote Rural", 76.9772, 14.1304, 8000, 650, "Far-western Sri Sathya Sai mandal village."),
  P("galiveedu", "Galiveedu", "Galiveedu", "Annamayya", "Remote Rural", 78.5060, 14.0234, 11000, 430, "Mandal village west of Rayachoti."),
  P("lakkireddipalle", "Lakkireddipalle", "Lakkireddipalle", "Annamayya", "Remote Rural", 78.6984, 14.1837, 9000, 360, "Mandal village north of Rayachoti."),
  P("vempalli", "Vempalli", "Vempalle", "YSR Kadapa", "Remote Rural", 78.4560, 14.3664, 14000, 210, "Mandal town in western Kadapa.", ["Vempalle"]),
  P("sidhout", "Sidhout", "Sidhout", "YSR Kadapa", "Remote Rural", 78.9635, 14.4683, 16000, 140, "Penna-side mandal town east of Kadapa.", ["Siddavatam"]),
  P("porumamilla", "Porumamilla", "Porumamilla", "YSR Kadapa", "Remote Rural", 78.9886, 15.0088, 18000, 160, "Northern Kadapa mandal town."),
  P("adoni", "Adoni", "Adoni", "Kurnool", "Remote Rural", 77.2731, 15.6253, 166000, 430, "Cotton town in western Kurnool district."),
  P("alur", "Alur", "Alur", "Kurnool", "Remote Rural", 77.2270, 15.3926, 14000, 450, "Mandal town south of Adoni.", ["Aluru"]),
  P("pattikonda", "Pattikonda", "Pattikonda", "Kurnool", "Remote Rural", 77.5014, 15.3954, 22000, 470, "Upland mandal town in Kurnool district."),
  P("banaganapalle", "Banaganapalle", "Banaganapalle", "Nandyal", "Remote Rural", 78.2250, 15.3206, 21000, 250, "Historic estate town in Nandyal district."),
  P("kuppam", "Kuppam", "Kuppam", "Chittoor", "Remote Rural", 78.3443, 12.7452, 22000, 680, "Southern Chittoor town near the Karnataka–Tamil Nadu borders."),
  P("palamaner", "Palamaner", "Palamaner", "Chittoor", "Remote Rural", 78.7477, 13.2004, 54000, 680, "Upland town west of Chittoor.", ["Palamaneru"]),
  P("punganur", "Punganur", "Punganur", "Chittoor", "Remote Rural", 78.5719, 13.3640, 55000, 620, "Mandal town in western Chittoor.", ["Punganuru"]),
  P("madanapalle", "Madanapalle", "Madanapalle", "Annamayya", "Remote Rural", 78.5009, 13.5558, 136000, 695, "Tomato-market town in Annamayya district."),
  P("satyavedu", "Satyavedu", "Satyavedu", "Tirupati", "Remote Rural", 79.9537, 13.4352, 12000, 40, "Rural mandal town in eastern Tirupati district."),

  // North coastal tribal and remote
  P("seethampeta", "Seethampeta", "Seethampeta", "Parvathipuram Manyam", "Tribal / Agency", 83.8171, 18.6937, 9000, 90, "Tribal mandal headquarters in Manyam district."),
  P("palakonda", "Palakonda", "Palakonda", "Parvathipuram Manyam", "Tribal / Agency", 83.7560, 18.6037, 28000, 70, "Manyam revenue town toward the Vamsadhara."),
  P("kurupam", "Kurupam", "Kurupam", "Parvathipuram Manyam", "Tribal / Agency", 83.5542, 18.8661, 8000, 140, "Tribal mandal headquarters in northern Manyam."),
  P("gummalakshmipuram", "Gummalakshmipuram", "Gummalakshmipuram", "Parvathipuram Manyam", "Tribal / Agency", 83.6556, 18.9743, 7000, 160, "Remote Manyam village near the Odisha border.", ["Gumma Lakshmipuram"]),
  P("salur", "Salur", "Salur", "Parvathipuram Manyam", "Remote Rural", 83.2081, 18.5177, 49000, 150, "Ghat town on the road into the Agency."),
  P("pachipenta", "Pachipenta", "Pachipenta", "Parvathipuram Manyam", "Tribal / Agency", 83.1132, 18.4792, 8000, 180, "Mandal village west of Salur."),
  P("veeraghattam", "Veeraghattam", "Veeraghattam", "Parvathipuram Manyam", "Remote Rural", 83.6095, 18.6876, 12000, 60, "Mandal town in Palakonda division."),
  P("pathapatnam", "Pathapatnam", "Pathapatnam", "Srikakulam", "Remote Rural", 84.0895, 18.7477, 14000, 40, "Inland Srikakulam mandal town."),
  P("kothuru", "Kothuru", "Kothuru", "Srikakulam", "Tribal / Agency", 83.8828, 18.7787, 11000, 50, "Northern Srikakulam mandal town.", ["Kotturu"]),
  P("sompeta", "Sompeta", "Sompeta", "Srikakulam", "Coastal / Island", 84.5840, 18.9425, 19000, 8, "Coastal mandal town near the Odisha border."),
  P("ichchapuram", "Ichchapuram", "Ichchapuram", "Srikakulam", "Coastal / Island", 84.6887, 19.1127, 36000, 10, "Northernmost coastal town of Andhra Pradesh."),
  P("narsipatnam", "Narsipatnam", "Narsipatnam", "Anakapalli", "Remote Rural", 82.6124, 17.6712, 34000, 70, "Upland town inland from the Anakapalli coast."),
  P("golugonda", "Golugonda", "Golugonda", "Anakapalli", "Tribal / Agency", 82.4685, 17.6788, 8000, 180, "Agency-edge mandal village in Anakapalli district."),

  // Godavari, Krishna, Guntur, Palnadu, Nellore rural / island / coastal
  P("polavaram", "Polavaram", "Polavaram", "Eluru", "Remote Rural", 81.6439, 17.2467, 14000, 30, "Godavari village at the Polavaram project."),
  P("buttayagudem", "Buttayagudem", "Buttayagudem", "Eluru", "Tribal / Agency", 81.3191, 17.2014, 12000, 50, "Agency-edge mandal town in Eluru district.", ["Buttaya Gudem"]),
  P("jeelugumilli", "Jeelugumilli", "Jeelugu Milli", "Eluru", "Tribal / Agency", 81.1330, 17.2123, 9000, 55, "Upland mandal village in Eluru district.", ["Jilugumilli"]),
  P("jangareddigudem", "Jangareddigudem", "Jangareddigudem", "Eluru", "Remote Rural", 81.2960, 17.1238, 48000, 45, "Upland market town in Eluru district.", ["Jangareddygudem"]),
  P("antarvedi", "Antarvedi", "Sakhinetipalle", "Dr. B.R. Ambedkar Konaseema", "Coastal / Island", 81.7343, 16.3325, 16000, 2, "Godavari-mouth village and coastal shrine."),
  P("razole", "Razole", "Razole", "Dr. B.R. Ambedkar Konaseema", "Coastal / Island", 81.8391, 16.4764, 14000, 3, "Delta mandal town in Konaseema."),
  P("mummidivaram", "Mummidivaram", "Mummidivaram", "Dr. B.R. Ambedkar Konaseema", "Coastal / Island", 82.1079, 16.6442, 22000, 4, "Delta mandal town east of Amalapuram."),
  P("avanigadda", "Avanigadda", "Avanigadda", "Krishna", "Coastal / Island", 80.9151, 16.0193, 26000, 3, "Island-side town in the Krishna delta."),
  P("nagayalanka", "Nagayalanka", "Nagayalanka", "Krishna", "Coastal / Island", 80.9177, 15.9490, 18000, 2, "Southern Krishna delta village near the Bay of Bengal."),
  P("repalle", "Repalle", "Repalle", "Bapatla", "Coastal / Island", 80.8314, 16.0192, 51000, 4, "Krishna-bank town in Bapatla district."),
  P("addanki", "Addanki", "Addanki", "Bapatla", "Remote Rural", 79.9738, 15.8110, 38000, 25, "Market town on the Guntur–Ongole road."),
  P("macherla", "Macherla", "Macherla", "Palnadu", "Remote Rural", 79.4364, 16.4761, 57000, 140, "Palnadu town toward the Nagarjuna Sagar hills."),
  P("vinukonda", "Vinukonda", "Vinukonda", "Palnadu", "Remote Rural", 79.7421, 16.0522, 62000, 90, "Hill-town mandal headquarters in Palnadu."),
  P("udayagiri", "Udayagiri", "Udayagiri", "SPSR Nellore", "Remote Rural", 79.3006, 14.8792, 18000, 90, "Historic hill fort town in western Nellore."),
  P("rapur", "Rapur", "Rapur", "SPSR Nellore", "Remote Rural", 79.5332, 14.2009, 12000, 70, "Upland mandal town west of Nellore."),
  P("venkatagiri", "Venkatagiri", "Venkatagiri", "Tirupati", "Remote Rural", 79.5809, 13.9576, 32000, 50, "Estate town in northern Tirupati district."),
  P("kandukur", "Kandukur", "Kandukur", "SPSR Nellore", "Remote Rural", 79.9071, 15.2130, 57000, 20, "Northern Nellore market town."),

  // Agency hamlets beyond the mandal towns
  P("borra", "Borra", "Ananthagiri", "Alluri Sitharama Raju", "Tribal / Agency", 83.0404, 18.2806, 3500, 705, "Cave hamlet on the Visakhapatnam–Araku ghat.", ["Borra Caves", "Borra Guhalu"]),
  P("sunkarametta", "Sunkarametta", "Dumbriguda", "Alluri Sitharama Raju", "Tribal / Agency", 82.9680, 18.2680, 2800, 980, "High Agency hamlet on the Araku ghat road."),
  P("yrameswaram", "Y. Ramavaram", "Y. Ramavaram", "Alluri Sitharama Raju", "Tribal / Agency", 81.8480, 17.8520, 7000, 280, "Remote Agency mandal headquarters in the Sileru forests.", ["Y Ramavaram", "Addateegala Agency"]),
  P("devipatnam", "Devipatnam", "Devipatnam", "Alluri Sitharama Raju", "Tribal / Agency", 81.6480, 17.3480, 8000, 48, "Godavari Agency village below the Papikonda hills."),
  P("vrpuram", "V.R. Puram", "V.R. Puram", "Alluri Sitharama Raju", "Tribal / Agency", 81.2780, 17.6820, 6000, 62, "River Agency mandal village near the Sabari.", ["VR Puram", "V R Puram"]),
  P("rajavommangi", "Rajavommangi", "Rajavommangi", "Alluri Sitharama Raju", "Tribal / Agency", 82.2280, 17.5220, 8000, 220, "Agency mandal village east of Rampachodavaram."),
  P("vararamachandrapuram", "Vararamachandrapuram", "Vararamachandrapuram", "Alluri Sitharama Raju", "Tribal / Agency", 81.1780, 17.5180, 5000, 55, "Far-western Godavari Agency village near the Telangana border.", ["Vara Ramachandrapuram"]),
  P("lothugedda", "Lothugedda", "Chintapalle", "Alluri Sitharama Raju", "Tribal / Agency", 82.3120, 17.8280, 4000, 820, "High Agency hamlet on the Chintapalli plateau."),
  P("downuru", "Downuru", "G.Madugula", "Alluri Sitharama Raju", "Tribal / Agency", 82.4180, 18.1180, 3500, 860, "Remote Agency hamlet west of Paderu."),
  P("makkuva", "Makkuva", "Makkuva", "Parvathipuram Manyam", "Tribal / Agency", 83.2520, 18.6680, 9000, 130, "Manyam mandal village toward the Salur Agency."),
  P("komarada", "Komarada", "Komarada", "Parvathipuram Manyam", "Tribal / Agency", 83.4780, 18.9180, 8000, 150, "Northern Manyam tribal mandal village."),
  P("mentada", "Mentada", "Mentada", "Vizianagaram", "Tribal / Agency", 83.2780, 18.4520, 7000, 140, "Agency-edge mandal village west of Salur."),

  // Nallamala tiger-reserve fringe
  P("pecheruvu", "Pecheruvu", "Dornala", "Prakasam", "Nallamala Forest", 78.9330, 16.0170, 2500, 310, "Forest hamlet on the Prakasam side of the Srisailam road.", ["Pecheruvu village"]),
  P("chinnarutla", "Chinnarutla", "Dornala", "Prakasam", "Nallamala Forest", 79.0020, 15.9050, 1800, 290, "Nallamala fringe hamlet near Dornala."),
  P("rollapenta", "Rollapenta", "Atmakur", "Nandyal", "Nallamala Forest", 78.7820, 15.7480, 2200, 340, "Tiger-reserve fringe village in the Nallamala forest."),
  P("mahanandi", "Mahanandi", "Mahanandi", "Nandyal", "Nallamala Forest", 78.6230, 15.4780, 8000, 220, "Temple village at the eastern foot of the Nallamala hills."),
  P("ahobilam", "Ahobilam", "Allagadda", "Nandyal", "Nallamala Forest", 78.7210, 15.1320, 6000, 280, "Hill temple village on the Nallamala fringe.", ["Ahobilam Temple", "Upper Ahobilam"]),
  P("bairluty", "Bairluty", "Atmakur", "Nandyal", "Nallamala Forest", 78.8480, 15.8220, 1500, 360, "Forest hamlet on the Srisailam ghat."),
  P("nagaluty", "Nagaluty", "Srisailam", "Nandyal", "Nallamala Forest", 78.9180, 15.7820, 1200, 350, "Remote Nallamala hamlet south of Srisailam."),
  P("farahabad", "Farahabad", "Srisailam", "Nandyal", "Nallamala Forest", 78.8680, 16.0120, 1800, 420, "Forest township on the Srisailam plateau."),
  P("veligonda", "Veligonda", "Tarlupadu", "Prakasam", "Nallamala Forest", 79.3480, 15.7180, 9000, 180, "Veligonda hill-fringe village in western Prakasam.", ["Veligonda hills"]),
  P("gundlakamma", "Gundlakamma", "Addanki", "Prakasam", "Remote Rural", 79.8220, 15.7780, 5000, 38, "Village on the Gundlakamma reservoir fringe.", ["Gundlakamma reservoir"]),

  // Remote Prakasam villages around Ongole's home district
  P("komarolu", "Komarolu", "Komarolu", "Prakasam", "Remote Rural", 79.0180, 15.2680, 8000, 180, "Remote western Prakasam mandal village."),
  P("veligandla", "Veligandla", "Veligandla", "Prakasam", "Remote Rural", 79.3820, 15.1780, 7000, 92, "Southern Prakasam mandal village."),
  P("hanumanthunipadu", "Hanumanthunipadu", "Hanumanthunipadu", "Prakasam", "Remote Rural", 79.3180, 15.0480, 6000, 72, "Far-southern Prakasam mandal village."),
  P("marripudi", "Marripudi", "Marripudi", "Prakasam", "Remote Rural", 79.8480, 15.5220, 9000, 42, "Inland Prakasam mandal village west of Ongole."),
  P("konakanamitla", "Konakanamitla", "Konakanamitla", "Prakasam", "Remote Rural", 79.7180, 15.6820, 8000, 48, "Mandal village between Podili and Darsi."),
  P("kothapatnam", "Kothapatnam", "Kothapatnam", "Prakasam", "Coastal / Island", 80.1550, 15.4280, 14000, 4, "Coastal mandal village south of Ongole.", ["Kotha Patnam"]),

  // Rayalaseema drought-prone and upland towns
  P("gooty", "Gooty", "Gooty", "Anantapur", "Remote Rural", 77.6320, 15.1180, 48000, 350, "Fort town in northern Anantapur district.", ["Gooty Fort"]),
  P("hindupur", "Hindupur", "Hindupur", "Sri Sathya Sai", "Remote Rural", 77.4920, 13.8290, 151000, 621, "Southern Rayalaseema town near the Karnataka border."),
  P("pulivendula", "Pulivendula", "Pulivendula", "YSR Kadapa", "Remote Rural", 78.2280, 14.4210, 65000, 280, "Upland town west of Kadapa, near RGUKT RK Valley.", ["Pulivendla"]),
  P("jammalamadugu", "Jammalamadugu", "Jammalamadugu", "YSR Kadapa", "Remote Rural", 78.3830, 14.8470, 46000, 180, "Gandikota-side town in western Kadapa.", ["Jammalamadugu", "Gandikota"]),
  P("badvel", "Badvel", "Badvel", "YSR Kadapa", "Remote Rural", 79.0580, 14.7450, 70000, 140, "Eastern Kadapa mandal town toward the Nallamala."),
  P("allagadda", "Allagadda", "Allagadda", "Nandyal", "Remote Rural", 78.5120, 15.1320, 42000, 210, "Southern Nandyal mandal town."),
  P("mantralayam", "Mantralayam", "Mantralayam", "Kurnool", "Remote Rural", 77.4280, 15.9420, 18000, 318, "Tungabhadra temple town on the Karnataka border.", ["Mantralayam", "Manchala"]),
  P("pileru", "Pileru", "Pileru", "Annamayya", "Remote Rural", 78.9460, 13.6560, 42000, 480, "Upland mandal town in southern Annamayya district.", ["Piler"]),
  P("rajampet", "Rajampet", "Rajampet", "Annamayya", "Remote Rural", 79.1580, 14.1950, 54000, 148, "Eastern Annamayya town toward the Cheyyeru."),
  P("srikalahasti", "Srikalahasti", "Srikalahasti", "Tirupati", "Remote Rural", 79.7030, 13.7500, 80000, 32, "Temple town on the Swarnamukhi.", ["Kalahasti", "Srikalahasti Temple"]),

  // North coast, deltas, islands and lagoon fringe
  P("palasa", "Palasa", "Palasa", "Srikakulam", "Coastal / Island", 84.4160, 18.7730, 57000, 12, "Cashew town on the north Andhra coast.", ["Palasa Kasibugga"]),
  P("baruva", "Baruva", "Sompeta", "Srikakulam", "Coastal / Island", 84.5880, 18.8820, 8000, 6, "Coastal hamlet between Sompeta and Ichchapuram.", ["Baruva port"]),
  P("kalingapatnam", "Kalingapatnam", "Gara", "Srikakulam", "Coastal / Island", 84.1280, 18.3380, 9000, 5, "Coastal village at the Vamsadhara mouth."),
  P("hopeisland", "Hope Island", "Kakinada Rural", "Kakinada", "Coastal / Island", 82.3260, 16.9750, 800, 2, "Sand-spit island off Kakinada harbour.", ["Hope Island Kakinada"]),
  P("uppada", "Uppada", "U.Kothapalli", "Kakinada", "Coastal / Island", 82.3330, 17.0830, 10000, 4, "Coastal weaving village north of Kakinada."),
  P("hamsaladeevi", "Hamsaladeevi", "Nagayalanka", "Krishna", "Coastal / Island", 80.9220, 15.9780, 7000, 2, "Diviseema island village at the Krishna mouth.", ["Diviseema", "Hamsaladeevi"]),
  P("nizampatnam", "Nizampatnam", "Nizampatnam", "Bapatla", "Coastal / Island", 80.6680, 15.9050, 18000, 3, "Fishing harbour on the Bapatla coast."),
  P("chirala", "Chirala", "Chirala", "Bapatla", "Coastal / Island", 80.3530, 15.8240, 87000, 6, "Coastal weaving town in Bapatla district."),
  P("krishnapatnam", "Krishnapatnam", "Muthukur", "SPSR Nellore", "Coastal / Island", 80.1250, 14.2880, 12000, 4, "Port village south of Nellore."),
  P("pulicat", "Pulicat", "Tada", "Tirupati", "Coastal / Island", 80.3160, 13.4160, 6000, 2, "Lagoon village on the Pulicat fringe.", ["Pulicat Lake", "Pazhaverkadu"]),
  P("sriharikota", "Sriharikota", "Sullurpeta", "Tirupati", "Coastal / Island", 80.2300, 13.7200, 8000, 8, "Island village on the Sriharikota barrier spit.", ["SHAR", "Sriharikota Island"]),
  P("sullurpeta", "Sullurpeta", "Sullurpeta", "Tirupati", "Coastal / Island", 80.0220, 13.7000, 27000, 8, "Mainland town beside the Pulicat and Sriharikota fringe."),
  P("bheemunipatnam", "Bheemunipatnam", "Bheemunipatnam", "Visakhapatnam", "Coastal / Island", 83.4470, 17.8910, 55000, 8, "Coastal town north of Visakhapatnam.", ["Bheemili"]),

  // Remaining district coverage so every reorganized district has more than its headquarters
  P("bobbili", "Bobbili", "Bobbili", "Vizianagaram", "Remote Rural", 83.3590, 18.5720, 57000, 107, "Historic fort town in Vizianagaram district."),
  P("kovvur", "Kovvur", "Kovvur", "East Godavari", "Remote Rural", 81.7310, 17.0160, 40000, 16, "Godavari-bank town opposite Rajamahendravaram."),
  P("narasapuram", "Narasapuram", "Narasapuram", "West Godavari", "Coastal / Island", 81.6980, 16.4360, 58000, 4, "Godavari-mouth town in West Godavari.", ["Narsapur"]),
  P("nuzvid", "Nuzvid", "Nuzvid", "Eluru", "Remote Rural", 80.8460, 16.7880, 58000, 42, "Mandal town beside RGUKT Nuzvid.", ["Nuzvid town", "Nuzividu"]),
  P("tiruvuru", "Tiruvuru", "Tiruvuru", "NTR", "Remote Rural", 80.6090, 17.1120, 28000, 72, "Northern NTR mandal town toward the Eastern Ghats."),
  P("tenali", "Tenali", "Tenali", "Guntur", "Remote Rural", 80.6400, 16.2430, 164000, 15, "Krishna-delta town in Guntur district."),
  P("mangalagiri", "Mangalagiri", "Mangalagiri", "Guntur", "Remote Rural", 80.5680, 16.4310, 107000, 24, "Town between Vijayawada and Guntur."),
];

export function apSearchPlaces() {
  return AP_PLACES.map((p) => ({
    ...p,
    group: p.category === "District HQ" ? `${p.district} district` : `${p.mandal} · ${p.district}`,
    extra: `${p.mandal} ${p.district} ${p.category} ${p.category.replace(/\s*\/\s*/g, " ")} ${(p.aliases ?? []).join(" ")} Andhra Pradesh village agency forest tribal coastal island remote rural`,
    boost: p.category === "District HQ" ? 2.4 : 2.1,
    village: true,
  }));
}

export function findApPlace(id) {
  return AP_PLACES.find((p) => p.id === id) ?? null;
}

export function formatPop(n) {
  if (!Number.isFinite(n)) return "Not listed";
  if (n >= 100000) return `About ${(n / 100000).toFixed(n >= 1000000 ? 1 : 2).replace(/\.0+$/, "")} lakh`;
  return `About ${n.toLocaleString("en-IN")}`;
}

export const RGUKT_CAMPUSES = [
  { id: "ongole", name: "RGUKT Ongole", short: "Ongole & SSN", at: [79.969, 15.5377] },
  { id: "rkv", name: "RGUKT RK Valley", short: "RK Valley", at: [78.5392, 14.3354] },
  { id: "nuzvid", name: "RGUKT Nuzvid", short: "Nuzvid", at: [80.8226, 16.7924] },
  { id: "sklm", name: "RGUKT Srikakulam", short: "Srikakulam", at: [83.8254, 18.2888] },
];

export function haversineKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function nearestRgukt(at) {
  let best = RGUKT_CAMPUSES[0], gap = Infinity;
  for (const campus of RGUKT_CAMPUSES) {
    const km = haversineKm(at, campus.at);
    if (km < gap) (gap = km), (best = campus);
  }
  return { ...best, km: gap };
}

export const VILLAGE_CATEGORIES = ["All", "District HQ", "Tribal / Agency", "Nallamala Forest", "Remote Rural", "Coastal / Island"];

export function filterApPlaces({ category = "All", district = "All" } = {}) {
  return AP_PLACES.filter((p) => (category === "All" || p.category === category) && (district === "All" || p.district === district));
}

export function categoryCounts(places = AP_PLACES) {
  const counts = { All: places.length };
  for (const cat of VILLAGE_CATEGORIES) if (cat !== "All") counts[cat] = 0;
  for (const p of places) counts[p.category] = (counts[p.category] ?? 0) + 1;
  return counts;
}

// Planner copy travels with the builder bundle, including offline sessions.
const pack = (map, zone, home, market, work, choose, drag, build, ready, wait, pay, undo, limit) =>
  ({ map, zone, home, market, work, choose, drag, build, ready, wait, pay, undo, limit });
export const planning = {
  en: pack('Districts', 'Zoning', 'Housing', 'Commerce', 'Industry',
    'Tap an open district to move there. Locks show the level needed.',
    'Tap or drag across empty land. Review the cost before you confirm.',
    'Build', 'Next month', 'Awaiting a road', 'Pay once. Each lot develops the month after a road touches its side.',
    'Remove a pending lot to recover its cost.', 'Select up to 16 lots.'),
  ru: pack('Районы', 'Зоны', 'Жильё', 'Торговля', 'Промзона',
    'Нажмите на открытый район, чтобы перейти к нему. У замка указан нужный уровень.',
    'Выделите до 16 свободных клеток. Стоимость появится до оплаты.',
    'Построить', 'В следующем месяце', 'Ждут дороги', 'Оплата один раз. Строительство начнётся в следующем месяце, если рядом есть дорога.',
    'До стройки можно удалить участок и вернуть деньги.', 'Выберите до 16 клеток.'),
  tj: pack('Ноҳияҳо', 'Минтақаҳо', 'Манзил', 'Савдо', 'Саноат',
    'Барои гузаштан ба ноҳия онро пахш кунед. Дар назди қулф сатҳи зарурӣ навишта шудааст.',
    'Хонаи холиро пахш кунед ё бо ангушт қитъаро интихоб кунед. Нарх пеш аз пардохт нишон дода мешавад.',
    'Сохтан', 'Моҳи оянда', 'Дар интизори роҳ', 'Як бор пардохт кунед. Сохтмон як моҳ пас аз пайдо шудани роҳ дар паҳлуи қитъа оғоз мешавад.',
    'Қитъаи холиро тоза кунед, то маблағ баргардад.', 'То 16 хона интихоб кунед.'),
  ar: pack('الأحياء', 'المناطق', 'سكن', 'تجارة', 'صناعة',
    'اضغط على حي متاح للانتقال إليه. يشير القفل إلى المستوى المطلوب.',
    'اضغط على أرض خالية أو اسحب لتحديد مساحة. ستظهر التكلفة قبل التأكيد.',
    'بناء', 'الشهر القادم', 'بانتظار طريق', 'تدفع مرة واحدة. يبدأ البناء بعد شهر من وصول طريق إلى جانب القطعة.',
    'أزل القطعة قبل البناء لاستعادة تكلفتها.', 'اختر حتى 16 قطعة.'),
  id: pack('Distrik', 'Zona', 'Hunian', 'Niaga', 'Industri',
    'Ketuk distrik terbuka untuk berpindah. Gembok menunjukkan level yang dibutuhkan.',
    'Ketuk atau seret di lahan kosong. Periksa biaya sebelum menyetujui.',
    'Bangun', 'Bulan depan', 'Menunggu jalan', 'Bayar sekali. Pembangunan dimulai sebulan setelah jalan tersedia di sisi petak.',
    'Hapus petak sebelum dibangun untuk mendapat pengembalian biaya.', 'Pilih hingga 16 petak.'),
  tr: pack('Semtler', 'Bölgeler', 'Konut', 'Ticaret', 'Sanayi',
    'Gitmek için açık bir semte dokunun. Kilidin yanında gereken seviye yazıyor.',
    'Boş araziye dokunun veya sürükleyin. Onaylamadan önce maliyeti görün.',
    'İnşa et', 'Gelecek ay', 'Yol bekliyor', 'Bir kez ödersiniz. Arsanın yanına yol geldiğinde ertesi ay inşaat başlar.',
    'İnşaat başlamadan arsayı silerek bedeli geri alın.', 'En fazla 16 arsa seçin.'),
  zh: pack('城区', '分区', '住宅', '商业', '工业',
    '点击已开放的城区即可前往。锁旁显示所需等级。',
    '点击空地或拖动选择区域，确认前可查看费用。',
    '建造', '下个月', '等待道路', '只需支付一次。地块一侧接通道路后，下个月开始建设。',
    '开工前移除地块可退还费用。', '最多选择16个地块。'),
  ms: pack('Daerah', 'Zon', 'Perumahan', 'Perniagaan', 'Industri',
    'Ketik daerah terbuka untuk ke sana. Mangga menunjukkan tahap yang diperlukan.',
    'Ketik atau seret pada tanah kosong. Semak kos sebelum mengesahkan.',
    'Bina', 'Bulan depan', 'Menunggu jalan', 'Bayar sekali sahaja. Pembinaan bermula sebulan selepas jalan sampai ke sisi lot.',
    'Padam lot sebelum dibina untuk mendapatkan bayaran balik.', 'Pilih sehingga 16 lot.'),
  fr: pack('Quartiers', 'Zonage', 'Logements', 'Commerce', 'Industrie',
    'Touchez un quartier ouvert pour y aller. Le cadenas indique le niveau requis.',
    'Touchez un terrain libre ou faites glisser le doigt. Vérifiez le coût avant de confirmer.',
    'Construire', 'Le mois prochain', 'En attente de route', 'Vous payez une fois. La construction commence le mois suivant l’arrivée d’une route en bordure de parcelle.',
    'Retirez une parcelle avant les travaux pour récupérer son coût.', 'Sélectionnez jusqu’à 16 parcelles.'),
  de: pack('Bezirke', 'Zonen', 'Wohnen', 'Handel', 'Industrie',
    'Tippe auf einen offenen Bezirk, um dorthin zu wechseln. Am Schloss steht die nötige Stufe.',
    'Tippe auf freie Flächen oder ziehe ein Rechteck. Prüfe die Kosten vor der Bestätigung.',
    'Bauen', 'Nächster Monat', 'Warten auf Straße', 'Du zahlst einmal. Der Bau beginnt im Monat nach dem Anschluss an eine angrenzende Straße.',
    'Entferne die Fläche vor Baubeginn, um die Kosten zurückzuerhalten.', 'Wähle bis zu 16 Felder.')
};

const project = (title, school, clinic, foundation, wing, opening, opened, local, short, missing, city, pay, funds, empty) =>
  ({ title, school, clinic, stages: [foundation, wing, opening], opened, local, short, missing, city, pay, funds, empty });
export const projects = {
  en: project('Major projects', 'School expansion', 'University hospital', 'Foundation', 'New wing', 'Opening', 'Open', 'District capacity', 'Shortfall', 'Still needed', 'Citywide', 'Fund stage', 'Available', 'Build a school or clinic first.'),
  ru: project('Крупные проекты', 'Расширение школы', 'Университетская больница', 'Фундамент', 'Новый корпус', 'Открытие', 'Открыто', 'Мест в районе', 'Не хватает мест', 'Ещё нужно', 'В городе', 'Оплатить этап', 'В наличии', 'Сначала постройте школу или клинику.'),
  tj: project('Лоиҳаҳои калон', 'Васеъ кардани мактаб', 'Беморхонаи донишгоҳӣ', 'Таҳкурсӣ', 'Бинои нав', 'Ифтитоҳ', 'Кушода шуд', 'Ҷойҳо дар ноҳия', 'Камбуди ҷой', 'Ҳанӯз лозим аст', 'Дар шаҳр', 'Пардохти марҳила', 'Мавҷуд', 'Аввал мактаб ё дармонгоҳ созед.'),
  ar: project('مشاريع كبرى', 'توسعة المدرسة', 'مستشفى جامعي', 'الأساسات', 'الجناح الجديد', 'الافتتاح', 'مفتوح', 'السعة في الحي', 'العجز', 'المطلوب', 'في المدينة', 'تمويل المرحلة', 'المتاح', 'ابنِ مدرسة أو عيادة أولاً.'),
  id: project('Proyek besar', 'Perluasan sekolah', 'Rumah sakit universitas', 'Fondasi', 'Gedung baru', 'Pembukaan', 'Dibuka', 'Kapasitas distrik', 'Kekurangan', 'Masih diperlukan', 'Di kota', 'Danai tahap', 'Tersedia', 'Bangun sekolah atau klinik dahulu.'),
  tr: project('Büyük projeler', 'Okul genişletme', 'Üniversite hastanesi', 'Temel', 'Yeni bina', 'Açılış', 'Açıldı', 'Bölge kapasitesi', 'Eksik kapasite', 'Gerekenler', 'Şehirde', 'Aşamayı finanse et', 'Mevcut', 'Önce bir okul veya klinik inşa edin.'),
  zh: project('大型项目', '扩建学校', '大学附属医院', '地基', '新楼', '开业', '已开放', '区内容量', '缺口', '仍需', '全市', '支付本阶段费用', '可用', '请先建造学校或诊所。'),
  ms: project('Projek besar', 'Peluasan sekolah', 'Hospital universiti', 'Asas', 'Bangunan baharu', 'Pembukaan', 'Dibuka', 'Kapasiti daerah', 'Kekurangan', 'Masih diperlukan', 'Di bandar', 'Biayai peringkat', 'Tersedia', 'Bina sekolah atau klinik dahulu.'),
  fr: project('Grands projets', 'Extension scolaire', 'Hôpital universitaire', 'Fondations', 'Nouvelle aile', 'Ouverture', 'Ouvert', 'Places du quartier', 'Places manquantes', 'Il manque', 'En ville', 'Financer', 'Disponible', 'Construisez d’abord une école ou une clinique.'),
  de: project('Großprojekte', 'Schulerweiterung', 'Universitätsklinikum', 'Fundament', 'Neubau', 'Eröffnung', 'Geöffnet', 'Plätze im Bezirk', 'Fehlende Plätze', 'Noch nötig', 'Stadtweit', 'Phase finanzieren', 'Verfügbar', 'Zuerst eine Schule oder Klinik bauen.')
};

const need = (title, water, jobs, school, clinic) => ({ title, water, jobs, school, clinic });
export const needs = {
  en: need('Local shortfalls', 'Water', 'Jobs', 'School places', 'Medical capacity'),
  ru: need('Чего не хватает в районах', 'Вода', 'Рабочие места', 'Места в школах', 'Места в клиниках'),
  tj: need('Камбудиҳои ноҳияҳо', 'Об', 'Ҷойҳои корӣ', 'Ҷойҳо дар мактаб', 'Ҷойҳо дар дармонгоҳ'),
  ar: need('احتياجات الأحياء', 'المياه', 'الوظائف', 'المقاعد الدراسية', 'سعة العيادات'),
  id: need('Kekurangan di distrik', 'Air', 'Lapangan kerja', 'Kursi sekolah', 'Kapasitas klinik'),
  tr: need('Bölgesel eksikler', 'Su', 'İş imkânı', 'Okul kontenjanı', 'Klinik kapasitesi'),
  zh: need('各区缺口', '供水', '岗位', '学位', '诊所容量'),
  ms: need('Kekurangan daerah', 'Air', 'Pekerjaan', 'Tempat sekolah', 'Kapasiti klinik'),
  fr: need('Besoins des quartiers', 'Eau', 'Emplois', 'Places scolaires', 'Capacité médicale'),
  de: need('Engpässe in den Bezirken', 'Wasser', 'Arbeitsplätze', 'Schulplätze', 'Klinikplätze')
};

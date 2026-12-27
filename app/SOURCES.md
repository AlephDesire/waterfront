# Belgrade Waterfront · 7.4 · Источники и точность

**Картография © OpenStreetMap contributors.** Данные OpenStreetMap и включённые производные геоданные предоставлены на условиях [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Сведения об авторстве и лицензии](https://www.openstreetmap.org/copyright). При публикации карты сохраняйте видимую атрибуцию и ссылку на лицензию. При распространении производной базы данных учитывайте условия ODbL о распространении на тех же условиях. Встроенный HTML содержит атрибуцию. В отдельный интерфейс с GLB её нужно добавить самостоятельно.

Основные геоданные загружены из [OSM API](https://api.openstreetmap.org/) 19 декабря 2026 года. При обновлении каталога 20 декабря добавлены отдельные объекты OpenStreetMap, в том числе в Savski park. Исходные границы двух выборок по долготе и широте зафиксированы в tools/download.sh. Фильтрация и преобразование изложены в tools/prepare.py. Снимки карт и спутниковая подложка не включены. Визуальные модели собраны программно.

## Каталог мест

Каталог на 20 декабря 2026 года включает **520 карточек**. У каждой записи [data/places.json](data/places.json) есть ссылка `source`. Отдельные филиалы одной сети считаются разными местами. Список не исчерпывает все предприятия района. Адреса, телефоны и состав арендаторов могут меняться. Даты публикации фотографий отличаются от даты сборки.

| Данные | Как получены и что означают |
| --- | --- |
| Galerija | Из [каталога Galerija Belgrade](https://www.galerijabelgrade.com/) взяты 360 карточек. На сайте ТЦ 292 относятся к разделу `shop`, 60 к `dine`, 8 к `entertainment`. Русские категории в карте сгруппированы по виду деятельности. |
| Этажи и помещения | [Поэтажный план Galerija](https://www.galerijabelgrade.com/en/map) упрощён и согласован с контуром здания. В [data/floorplan.json](data/floorplan.json) записан 351 контур для 345 мест на пяти уровнях. Для ряда помещений сведения об этаже на схеме и в описании различаются. Ссылка `mapSource`, если она есть, ведёт к схеме ТЦ. Номера входов служат ориентирами. |
| Остальные места района | Для 160 записей использованы страницы [Belgrade Waterfront](https://www.belgradewaterfront.com/), сайты заведений и операторов, в том числе [Marriott](https://www.marriott.com/en-us/hotels/begxr-the-st-regis-belgrade/overview/), [Belgrade 360](https://www.belgrade360deck.com/en/), [BENU](https://benu.rs/beograd-bw-1614356764) и [Maxi](https://www.maxi.rs/storedetails/prodavnica-686). Для отдельных адресов использованы справочники OpenStreetMap, PlanPlus, 011info и сервис Wolt. |
| Положение на карте | Контуры домов и часть отметок заведений взяты из OpenStreetMap. Поле `osm` ведёт к исходному объекту, если он указан. Координаты в [data/places.geojson](data/places.geojson) и [data/places.csv](data/places.csv) могут относиться к фасаду, помещению, точке заведения или зданию. Точный способ привязки записан в `locationKind` и описан в [README.md](../README.md). |

### Вывески и изображения

Карточка с пометкой **«Есть фото вывески»** содержит ссылку `signPhoto` на внешний снимок либо фотогалерею. Так отмечены 42 места. Изображения помогают сверить написание, цвет, форму и сторону фасада. Масштаб, высота, шрифт, подсветка и расстояния до соседних витрин воссозданы приблизительно. Точки съёмки и координаты дверей на месте не измерялись.

- У BW Residences взаимное положение вывесок видно на снимках [Kafeterija](https://www.belgradewaterfront.com/static/uploads/Kafeterija_Belgrade_Waterfront_1-min.jpg) и [офиса продаж](https://www.belgradewaterfront.com/static/uploads/2024/12/sava-promenada-sales-centre-1-scaled-640x640.jpg). Для угловой витрины [Jamie’s Italian](https://www.suncobranizarestorane.com/fileadmin/_processed_/4/e/csm_union-drvo-referenca-jamies-2_8a1f31314f.webp) использована фотография Union Drvo. На противоположной стороне ориентиром служит [Flower Room](https://www.belgradewaterfront.com/static/uploads/4-2-3.jpg).
- Вид набережной у Galerija сверен по материалам [Cotto](https://www.cotto.rs/gallery/cotto_restaurant_2.jpg), [Union Drvo Adria для Cross](https://www.uniondrvoadria.com/fileadmin/user_upload/reference/restoran-cross-waterfront/Cross_basta_2.jpg), [Galerija для KFC и TISI](https://bg-gallery.s3.amazonaws.com/django-summernote/2025-04-16/96a8d237-1f18-48c5-abd1-04c800a29a67.jpeg) и [снимку Stella Production для Mondo с McDonald’s и Walter](https://static2.mondo.rs/Picture/1303777/jpeg/Restorani-u-Galeriji-s-pogledom-na-reku.-Foto-Stella-Production.jpg?ts=2023-09-15T12%3A33%3A28).
- Для второй линии среди источников есть фотографии [пекарни Lulu](https://www.belgradewaterfront.com/static/uploads/2023/08/LULU-u-Beogradu-na-vodi-2.jpg), [Banca Intesa](https://www.belgradewaterfront.com/static/uploads/Banca-Intesa-Beograd-na-vodi-1536x1024-1.jpg) и [SLOJ](https://www.belgradewaterfront.com/static/uploads/2025/11/sloj-bistro-and-bakery-u-bw-aurora.jpg.jpg). У отеля [The St. Regis Belgrade](https://www.marriott.com/en-us/hotels/begxr-the-st-regis-belgrade/photos/) область нажатия совмещена с буквами на модели Kula.

Ещё для 9 мест в Galerija подтверждена связь с помещением, но фотографий наружной надписи для сверки нет. Их показывает отдельный слой **«Бренды по плану ТЦ»**, включённый при первом запуске. Эта привязка не подтверждает наличие наружной рекламы.

Для 14 объектов с `accuracy: "location"` известна привязка заведения, но нет снимка, подтверждающего вид вывески именно на этом фасаде. Для девяти из них надписи не создавались. Для пяти магазинов слой **«Оформление Maxi по образцу»** показывает условные знаки сети. Адреса приведены в справочнике Maxi для магазинов [686](https://www.maxi.rs/storedetails/prodavnica-686), [696](https://www.maxi.rs/storedetails/prodavnica-696), [744](https://www.maxi.rs/storedetails/maxi-744), [745](https://www.maxi.rs/storedetails/prodavnica-745) и [632](https://www.maxi.rs/storedetails/prodavnica-632). У шестого магазина, в BW Quartet 2, вход виден на [фотографии Belgrade Waterfront](https://www.belgradewaterfront.com/static/uploads/2026/03/Maxi-BW-Quartet-2-Ulaz.webp). Для [седьмого магазина в Galerija](https://www.galerijabelgrade.com/sr/shop/maxi) используется схема ТЦ.

В [data/storefronts.json](data/storefronts.json) поля `source`, `photo` и `markURL` указывают соответственно на карточку, фотографию и файл фирменного знака, когда они доступны. В `assets/marks/` находится графика из каталога Galerija. В `src/retail.js` часть знаков масштабируется и перекрашивается для модели, другие надписи рисуются программно. Фотографии фасадов в комплект не включены.

Названия и логотипы используются для идентификации заведений. Права на них принадлежат соответствующим правообладателям. Проект не предоставляет отдельной лицензии на знаки брендов, материалы Galerija и сторонние фотографии. При использовании в других проектах проверяйте условия правообладателей. Условия CC0, указанные ниже для неба и покрытий, относятся только к этим ресурсам.

### Условные витрины и интерьеры

Файл [data/infill.json](data/infill.json) создаёт `node app/tools/infill.mjs`. Источники для 113 заведений каталога называют только здание, поэтому место двери, ширина витрины, цвет и шрифт вывески на фасаде выбраны автоматически. Ещё 111 помещений с простыми сербскими надписями («Пекара», «Књижара» и подобными) заполняют пустые первые этажи и не обозначают реальных арендаторов. Обе группы показывает слой **«Условные витрины»**.

Обстановка всех 275 помещений, в которые можно войти, создана в коде по типу заведения. Она не воспроизводит настоящие планировки, товары, цены или персонал. Для Pro Point Estetik свободного участка фасада не нашлось, место есть только в каталоге.

### Внутри Galerija

Контуры 347 помещений на уровнях 0, 1 и 2, их названия и этажи взяты с [плана ТЦ](https://www.galerijabelgrade.com/en/map) из [data/floorplan.json](data/floorplan.json). Общий облик с прозрачной крышей, галереями, мостами и кирпичными опорами сделан по [фотографиям Gradnja](https://www.gradnja.rs/galerija-beograd-etfe-krov-arhipro-otvaranje/). На плане нет проёмов в перекрытиях, эскалаторов, опор и дверей. Они расставлены вручную в [data/mall-streets.json](data/mall-streets.json), поэтому их места условны. Условны также отделка, мебель, шрифты вывесок, посетители и точки шести входов. Номера входов выведены из подсказок «ближайший вход» в карточках арендаторов. Витрины и стены в [data/mall.json](data/mall.json) рассчитывает `tools/mall.mjs`.

### Смотровая и вид с высоты

Высота 155 м и 41-й этаж взяты с [сайта Belgrade 360 Deck](https://www.belgrade360deck.com/en/) и материалов [застройщика](https://www.belgradewaterfront.com/). Стеклянные стены, круглые колонны, дощатый пол, реечный потолок, подвесные облака и латунные зрительные трубы повторяют общий вид зала на опубликованных фотографиях. Размеры, ядро с лифтами, бар, мебель и расстановка условны. Панорамный подъём снаружи башни придуман, настоящий лифт идёт внутри.

Город за границей района виден только со смотровой и с дрона. Контуры зданий, улицы, парки, реки и мосты загружены из OpenStreetMap через Overpass API 27 декабря 2026 года. Здания упрощены до прямоугольных объёмов. Если в OpenStreetMap нет высоты или этажности, высота подобрана условно. Крыши, окна и цвета условны, рельеф не показан. Высоты Београђанки и храма Святого Саввы заданы приблизительно.

### Летние террасы и Savski park

У 47 заведений в `data/places.json` есть сведения о террасе. Поле `terrace.source` ведёт к источнику, `terrace.photo` — к фотографии, если она доступна. Для 42 площадок есть отдельные виды в 3D. В остальных пяти случаях сохранены сведения в каталоге. Цвета, типы навесов, ограждения и мебель воспроизведены с разной степенью детализации. Положение границ, габариты, количество посадочных мест и сезон работы на месте не проверялись.

- На [снимке Red Queen в Gde ćemo](https://www.gdecemo.rs/images/company/large/66606117_3077127552299247_4082069602543075328_n-dSHn.jpg) видны четыре светлых зонта, две широкие графитовые маркизы, тёмные цветочницы и проход посередине. Для площадок у Galerija использованы в том числе [галерея Cotto](https://www.cotto.rs/gallery/cotto_restaurant_2.jpg) и [фото Cross от Union Drvo Adria](https://www.uniondrvoadria.com/fileadmin/user_upload/reference/restoran-cross-waterfront/Cross_basta_2.jpg).
- Модель Vagon Restoran BW опирается на [контур вагона](https://www.openstreetmap.org/way/838740198) и [точку ресторана](https://www.openstreetmap.org/node/13234199706) в OpenStreetMap. [Фотографии Vagon](https://vagon-restoran.beterdesign.com/ambijent) показывают остекление пристройки, диваны, плетёные светильники и зелёную изгородь у террасы. Габариты и расстановка мебели приблизительны. В [каталоге Belgrade Waterfront](https://www.belgradewaterfront.com/hrana-pice/restoran-pistacchio/) место также встречается под названием Pistacchio. В каталоге карты оно учтено один раз под названием со [страницы бронирования Vagon](https://vagon-restoran.beterdesign.com/rezervacije).
- Для [Kafeterija в Savski park](https://kafeterija.com/en/cafes/savski-park) использована [точка OpenStreetMap](https://www.openstreetmap.org/node/12539468344). Форма и размеры киоска в модели условны. Подтверждения отдельной летней площадки у киоска нет.

## Здания и картография

| Объект | Основа |
| --- | --- |
| Kula Beograd | [SOM, габариты и этажность](https://www.som.com/projects/kula-belgrade/), [Miljković и соавторы, геометрия перехода](https://scindeks-clanci.ceon.rs/data/pdf/2217-8139/2021/2217-81392104269M.pdf), OSM 670824807, 933848543, 933848544 |
| Galerija | [Застройщик](https://www.belgradewaterfront.com/en/news/galerija-belgrade-the-biggest-shopping-mall-in-the-region-has-opened-its-doors/), [конструкция крыши](https://www.gradnja.rs/galerija-beograd-etfe-krov-arhipro-otvaranje/), OSM 542341429, 972051365 |
| Вокзал и памятник | [Савская площадь](https://www.belgradewaterfront.com/en/amenities/sava-square/), [Pošta Srbije](https://www.posta.rs/eng/info/vest-detaljnije.aspx?ID=9276), OSM 23653372 и узел 8287534001 |
| Старый мост | [Инженерный отчёт CIP](https://www.beoland.com/images/most_na_savi/eng/Environmental-Impact-Assessment-Study-English.pdf), [снятие арки 30 июля 2025 года](https://mostogradnjaing.rs/en/steel-arch-removed-to-the-shore/), OSM 145575861 и 390600954 |
| Проектные корпуса | [План BW Bonaca](https://www.belgradewaterfront.com/static/uploads/2024/08/BW-Bonaca-Floor-plans.pdf), [план BW Dolce](https://www.belgradewaterfront.com/static/uploads/2024/05/BW-DOLCE.pdf), [BW Bella](https://www.belgradewaterfront.com/en/properties/bella/) |
| Жилые дома | Прямые ссылки для каждого объекта BW приведены в data/catalog.csv и в src/notes.js. Использованы опубликованные сведения и визуальные референсы застройщика, архитекторов и подрядчиков. |

Контуры трёх проектных зданий интерпретированы схематически по взаимному расположению корпусов и границам участка OSM 1370835634. Положение и ориентация уточнялись по границам участка, в том числе ручной сдвиг Bella примерно на 7 м. Финальные контуры, входы и даты готовности требуют проверки.

[Three.js r170](https://github.com/mrdoob/three.js/tree/r170) и используемые модули поставляются под лицензией MIT. Текст включён в HTML и vendor/THREE-LICENSE.txt. Сборка использует esbuild. Изображения и готовые 3D-модели застройщика в комплект не входят.

## Архитектура первой линии

Контуры OpenStreetMap задают положение зданий на карте. Форма верхних этажей, пропорции фасадов и детали уличного уровня восстановлены по планам, проектным визуализациям и фотографиям. Фотографии использованы только для визуальной сверки и в модели не встроены.

### BW Residences · башни A и B с общим подиумом

- По [фотографиям CRE International](https://www.creinternational.com/projects/residential/bw-residences/) и [снимку Предрага Вучковича](https://commons.wikimedia.org/wiki/File:Belgrade_Waterfront_Predrag_Vuckovic_BW_RESIDENCES.jpg) восстановлены ступенчатые торцы башен, светлые края перекрытий, ряды балконов и чередование остекления с коричневыми панелями. На [виде со стороны улицы](https://www.atriumproperties.com/thumb.php?agency=0&file=projects%2F8%2F8_1_1638276475.jpg&maxh=643&maxw=857) видны террасы, опоры и отступы верхних этажей.
- Для общего подиума использованы [Geberit View 2019, с. 6–8](https://www.barbourproductsearch.info/Reference_Magazine_View_2019-file096491.pdf#page=6) и [фото открытия комплекса](https://www.belgradewaterfront.com/en/news/belgrade-waterfront-announces-completion-of-first-residential-buildings-bw-residences/). По ним уточнены пропорции витрин со стороны набережной и оформление террасы над торговой галереей.
- Высота башен 72 м взята из OSM. Отметка площадки над подиумом 8,6 м, глубина террас, разбивка витрин, расположение входов, перголы и оборудования на крыше приблизительны.

### BW Terraces

[Фотографии Ильи Иванова в Gradnja](https://www.gradnja.rs/bw-terraces-beograd-na-vodi-rmjm/) показывают, как меняется контур плит от этажа к этажу. По ним оценены глубина выступов и расположение проёмов со стороны Савы. [Описание архитекторов RMJM](https://rmjm.com/bw-terraces-begins-construction/) поясняет, как за линией открытых террас проходит остеклённый фасад.

### BW Perla и BW Riviera

| Объект | Что использовано в модели |
| --- | --- |
| BW Perla | [План квартиры 101 с положением на этаже](https://www.belgradewaterfront.com/static/uploads/2024/11/20220613_BW_PERLA-FLOOR_01_UNIT_01.pdf) помог определить ориентацию корпуса. По [карточке проекта RMJM](https://rmjm.com/portfolio/bw-perla/) и [описанию архитекторов](https://rmjm.com/bw-perla-of-belgrade-waterfront/) восстановлены очертания террас, отступ верхнего этажа и главный вход. |
| BW Riviera | [Планы квартир 105, 106 и 1004](https://www.belgradewaterfront.com/static/uploads/2026/04/BW_RIVIERA.pdf) показывают расположение крыльев и балконов. На [визуализациях RMJM](https://rmjm.com/portfolio/bw-riviera/) видны линии перекрытий, светло-золотистая отделка и силуэт крыши. [Материалы застройщика](https://www.belgradewaterfront.com/en/properties/bw-riviera/) использованы для сверки вида с реки и расположения спа-павильона. |
| Оба корпуса | [Материалы CRE International](https://www.creinternational.com/projects/residential/bw-riviera-and-perla/) показывают взаимное расположение зданий. [Подрядчик NOVKOL](https://novkol.co.rs/en/bw-perla-bw-riviera-2/) указывает состав этажей блока 17b по сербской системе обозначений. |

В модели каждого дома **26 надземных уровней**. В это число входят входной этаж, 24 основных этажа и отступающий от края фасада пентхаус. В описаниях RMJM указаны 25 этажей над входным уровнем. Два подземных уровня в модель не включены.

Высота **86,2 м** для каждого корпуса расчётная. Планы и проектные визуализации позволяют приблизительно восстановить внешний облик. Размеры отдельных балконов, форма спа-павильона и благоустройство двора показаны условно, без натурных обмеров.

### Kula Beograd и площадь перед башней

- [SOM](https://www.som.com/projects/kula-belgrade/) приводит высоту, этажность и угол поворота башни. Схемы 7 и 15 в [статье Miljković и соавторов](https://scindeks-clanci.ceon.rs/data/pdf/2217-8139/2021/2217-81392104269M.pdf) показывают, как меняется форма этажа при переходе от гостиничной части к жилой.
- [Проект SWA Group](https://www.swagroup.com/projects/kula-belgrade/) использован для сверки рисунка мощения и связи площади с набережной. По [фотогалерее The St. Regis Belgrade](https://www.marriott.com/en-us/hotels/begxr-the-st-regis-belgrade/photos/) уточнены пропорции остекления и входной группы.
- Высота отдельных этажей, размеры стеклянных панелей, рисунок мощения и расположение посадок воспроизведены приблизительно.

## Вторая линия и вечернее освещение

Для семи жилых корпусов сохранена привязка к контурам OpenStreetMap. Высоты Vista, Parkview, Arcadia и Aurora взяты из описаний проектов. Высоты Magnolia и обоих корпусов Simfonija оценены по этажности. У четырёх высотных домов в 82 м включён верхний технический объём. У остальных корпусов указаны отметки крыш без инженерного оборудования.

| Корпуса | Высота и этажность в модели | Как уточняли внешний вид |
| --- | --- | --- |
| BW Simfonija, Херцеговачка 15 и 15а | № 15 — около 60,2 м и 18 уровней. № 15а — около 57 м и 17 уровней. В обоих случаях учтены входной этаж и два верхних уровня с отступом от фасада. | По [фотографии двора и материалам Arhi Pro](https://www.arhipro.com/bw-simfonija) и [видам с противоположной стороны от Conventus](https://www.conventus.rs/portfolio-collections/mixed-use/simfonija) восстановлены ряды лоджий, рисунок светлой облицовки, тёмные верхние этажи и козырьки. |
| BW Magnolia | Около 18 м. Пять жилых этажей над невысоким основанием. | На [фотографиях RMJM](https://rmjm.com/portfolio/belgrade-waterfront-magnolia/) и [снимке застройщика после завершения строительства](https://www.belgradewaterfront.com/en/news/the-4th-belgrade-waterfront-building-completed-the-moving-in-started-in-bw-magnolia/) видны пропорции корпуса, остекление и отступ верхнего этажа. |
| BW Vista и BW Parkview | По 82 м и 23 жилых этажа. [Подрядчик Energoprojekt](https://www.energoprojekt.rs/belgrade-waterfront-plot-18-two-residential-buildings-vista-parkview-belgrade-serbia/?lang=en) указывает входной уровень отдельно. Поэтому в модели указано 24 надземных уровня, а исходное значение 23 сохранено в osm_levels. Проектная высота указана в [репортаже RTS](https://www.rts.rs/lat/vesti/ekonomija/2908860/.html?print=true) и [описании застройщика](https://www.belgradewaterfront.com/en/news/revealing-bw-parkview-introducing-urban-living-surrounded-by-nature-within-belgrade-waterfront/). | Для фасадов использованы фотографии [Parkview](https://www.masinoprojekt.co.rs/reference/belgrade-waterfront-residential-towers-parkview) и [Vista](https://westproperties.rs/en/projekti/bw-vista/8). Двор и соседний торговый павильон сверены по материалам [EuroRent](https://eurorent.rs/pdf.php?id=42817) и [Atrium](https://atrium.fm/portfolio/bw-vista-parkview/). |
| BW Arcadia и BW Aurora | По [данным застройщика](https://www.belgradewaterfront.com/en/news/special-incentives-for-purchasing-the-apartments-in-bw-aurora-and-bw-arcadia/), проектная высота каждой башни составляет 82 м. В OSM учтено по 24 уровня, включая входной. | Рисунок балконов и остекления уточнён по [буклету Arcadia, с. 5, 28, 41 и 49](https://www.agencygradac.com/images/BelgradeWaterfront/BW_Arcadia_eBrochure.pdf#page=5), [буклету Aurora, с. 34–35](https://goiconnect.com/regionimages/49/DevelopmentPDFs/7129_BW-vseLQ-Acro5.pdf#page=34) и [материалам Nova Zgrada](https://novazgrada.rs/en/bw-aurora--lot322). Для озеленения использован [вид двора Arcadia](https://www.turistcentar.com/centri/belgrade-waterfront-beograd-na-vodi-bw-arcadia-lux-beograd-srbija). |

Пять вспомогательных строений показаны приближённо по контурам OSM. Места входов, размеры проёмов, глубина балконов и расположение оборудования на кровлях требуют проверки на месте. Для трёх дворов контуры игровых площадок взяты из OSM. Мощение, скамьи, посадки и игровые конструкции смоделированы условно.

Для вечернего вида Kula Beograd ориентиром служило [описание подсветки верхней части башни](https://www.belgradewaterfront.com/en/news/kula-belgrade-gets-crown-to-the-observation-deck-on-the-41st-floor-in-25-seconds/). Освещение улиц, свет в окнах и вид растительности в сумерках выбраны для наглядности. По этой сцене нельзя оценить фактическую освещённость района или заселённость домов.

## Материалы и набережная

| Элемент | Происхождение |
| --- | --- |
| Дневной и вечерний свет | Панорамы Poly Haven [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) и [Qwantani Dusk 2](https://polyhaven.com/a/qwantani_dusk_2_puresky). Применена тональная компрессия, изображения сохранены в JPEG. Съёмка неба сделана в других местах |
| Мощение и асфальт | Poly Haven [Concrete Pavement](https://polyhaven.com/a/concrete_pavement), [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02), [Clean Asphalt](https://polyhaven.com/a/clean_asphalt), [Asphalt 06](https://polyhaven.com/a/asphalt_06). Ресурсы Poly Haven распространяются на условиях [CC0](https://polyhaven.com/license) |
| Газон | ambientCG [Grass005](https://ambientcg.com/a/Grass005), [CC0](https://docs.ambientcg.com/license/). Текстуры покрытий подобраны по внешнему виду и откалиброваны для освещения сцены |
| Мост Selfi most | [Осевая линия OSM 1201763412](https://www.openstreetmap.org/way/1201763412), [описание застройщика](https://www.belgradewaterfront.com/en/news/selfie-bridge-in-front-of-kula-belgrade/), [публикация Gradnja](https://www.gradnja.rs/nad-savom-se-nadvija-providni-most-raspona-116-metara-bez-stubova-u-vodi/). Профиль настила, опоры и стеклянная вставка приближённые |
| Набережная и светильники | Визуальные ориентиры [SWA Group](https://www.swagroup.com/projects/belgrade-waterfront-master-plan/), [пространство у Kula](https://www.swagroup.com/projects/kula-belgrade/), [Technilum](https://www.technilum.com/en/projects/belgrade-waterfront/) и [Schrack](https://www.schrack.rs/servisi/reference/sava-promenada). Включена собственная геометрия, фотографии из этих источников в комплект не входят |
| Озеленение, машины и река | Процедурная геометрия, текстуры листвы и коры, модели машин и рябь созданы в исходных модулях. Транспорт и растительность размещены для визуализации. Уровень воды условный |
| Обзорные пути | Составлены в локальной проекции по береговой линии, мосту и полигону воды OSM. Данные и производные геоданные включены на условиях ODbL. Названия точек указывают на ориентиры, видимые в сцене |

Три изображения неба и текстуры покрытий в assets/ можно использовать по CC0. Для геоданных действуют условия ODbL, указанные в начале этого файла. Условия Three.js сохранены в vendor и включены в HTML.


## Уличные сцены, интерьеры и кадры

- Для заката использована панорама [Evening Road 01 (Pure Sky)](https://polyhaven.com/a/evening_road_01_puresky) из Poly Haven, [CC0](https://polyhaven.com/license). Изображения неба служат художественным окружением. Направление и высота солнца подобраны для визуализации.
- Два атласа, assets/interiors-residential.webp и assets/retail-interiors.jpg, содержат специально сгенерированные для сцены изображения интерьеров. Они не показывают реальные жилища или арендаторов. Работы с материалами перечислены в src/envelope.js и src/retail.js. Фотографии фасадов из сторонних источников в состав атласов не входят.
- Декор балконов, конструкции витрин и мебель террас смоделированы для иллюстрации архитектурного масштаба. Визуализация не предназначена для вывода о конкретных жильцах, их распорядке или коммерческих договорах.
- Время суток, облака, дождь, снег, лужи и звёзды рассчитываются в браузере. Положение солнца приблизительное. Трамвай, рельсы на Савской, лодки и их маршруты условные и не показывают настоящие линии и расписание. Звуки и музыка синтезируются в `src/sound.js`, записей в проекте нет.
- Маршруты пешеходов и автомобилей построены на основе геометрии модели и картографии OSM. Положения, скорости и облик людей и автомобилей вымышлены. Модели не используют данные наблюдения за посетителями.
- Изображения в `assets/previews/` и `../docs/BW_Terraces_v7.jpg` получены из 3D-карты. Они показывают исходную сцену и используют картографическую основу © OpenStreetMap contributors. При публикации сохраните атрибуцию и ссылку [openstreetmap.org/copyright](https://www.openstreetmap.org/copyright).

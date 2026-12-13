/**
 * Approximate city-centre coordinates (latitude, longitude) for every gazetteer city,
 * keyed by its primary name. Used only to tell a player how far, and in which direction,
 * the answer lies from a wrong guess; the feedback is rounded, so a few kilometres of
 * error don't matter. Challenge cities use their own, more precise centres.
 * Tests check every city has an entry and sits near the others in its country.
 */
const RAW = `
Aarhus|56.16|10.20
Aberdeen|57.15|-2.09
Abidjan|5.36|-4.01
Abu Dhabi|24.45|54.38
Abuja|9.06|7.49
Acapulco|16.85|-99.82
Accra|5.60|-0.19
Adana|37.00|35.32
Addis Ababa|9.03|38.74
Adelaide|-34.93|138.60
Agra|27.18|78.01
Ahmedabad|23.02|72.57
Albuquerque|35.08|-106.65
Aleppo|36.20|37.13
Alexandria|31.20|29.92
Algiers|36.75|3.06
Almaty|43.24|76.89
Amman|31.95|35.93
Amsterdam|52.37|4.90
Anchorage|61.22|-149.90
Ankara|39.93|32.86
Antalya|36.90|30.70
Antananarivo|-18.88|47.51
Antwerp|51.22|4.40
Asmara|15.32|38.93
Astana|51.17|71.43
Asuncion|-25.26|-57.58
Athens|37.98|23.73
Atlanta|33.75|-84.39
Auckland|-36.85|174.76
Austin|30.27|-97.74
Baghdad|33.31|44.37
Baku|40.41|49.87
Bali|-8.65|115.22
Baltimore|39.29|-76.61
Bamako|12.64|-8.00
Bandung|-6.91|107.61
Bangalore|12.97|77.59
Bangkok|13.76|100.50
Banjul|13.45|-16.58
Barcelona|41.39|2.17
Bari|41.12|16.87
Basel|47.56|7.59
Beijing|39.90|116.40
Beirut|33.89|35.50
Belfast|54.60|-5.93
Belgrade|44.79|20.45
Belo Horizonte|-19.92|-43.94
Bergen|60.39|5.32
Berlin|52.52|13.40
Bern|46.95|7.45
Bilbao|43.26|-2.93
Birmingham|52.49|-1.89
Bishkek|42.87|74.59
Bogota|4.71|-74.07
Bologna|44.49|11.34
Bonn|50.74|7.10
Bordeaux|44.84|-0.58
Boston|42.36|-71.06
Bratislava|48.15|17.11
Brasilia|-15.79|-47.88
Brazzaville|-4.27|15.28
Bremen|53.08|8.80
Brisbane|-27.47|153.03
Bristol|51.45|-2.59
Brno|49.20|16.61
Bruges|51.21|3.22
Brussels|50.85|4.35
Bucharest|44.43|26.10
Budapest|47.50|19.04
Buenos Aires|-34.60|-58.38
Buffalo|42.89|-78.88
Busan|35.18|129.08
Cairo|30.04|31.24
Calgary|51.05|-114.07
Cali|3.45|-76.53
Cambridge|52.21|0.12
Canberra|-35.28|149.13
Cancun|21.16|-86.85
Cannes|43.55|7.02
Cape Town|-33.92|18.42
Caracas|10.49|-66.88
Cardiff|51.48|-3.18
Cartagena|10.39|-75.51
Casablanca|33.57|-7.59
Charleston|32.78|-79.93
Charlotte|35.23|-80.84
Chengdu|30.57|104.07
Chennai|13.08|80.27
Chiang Mai|18.79|98.98
Chicago|41.88|-87.63
Chongqing|29.56|106.55
Christchurch|-43.53|172.64
Cincinnati|39.10|-84.51
Cleveland|41.50|-81.69
Cologne|50.94|6.96
Colombo|6.93|79.86
Columbus|39.96|-83.00
Conakry|9.64|-13.58
Copenhagen|55.68|12.57
Cordoba|-31.42|-64.18
Cork|51.90|-8.47
Curitiba|-25.43|-49.27
Cusco|-13.53|-71.97
Dakar|14.69|-17.45
Dalian|38.91|121.61
Dallas|32.78|-96.80
Damascus|33.51|36.29
Da Nang|16.05|108.22
Dar es Salaam|-6.79|39.21
Darwin|-12.46|130.84
Delhi|28.61|77.21
Denver|39.74|-104.99
Detroit|42.33|-83.05
Dhaka|23.81|90.41
Doha|25.29|51.53
Dortmund|51.51|7.47
Dresden|51.05|13.74
Dubai|25.20|55.27
Dublin|53.35|-6.26
Dubrovnik|42.65|18.09
Durban|-29.86|31.02
Dusseldorf|51.23|6.78
Edinburgh|55.95|-3.19
Edmonton|53.55|-113.49
Eindhoven|51.44|5.48
El Paso|31.76|-106.49
Florence|43.77|11.26
Fortaleza|-3.73|-38.53
Frankfurt|50.11|8.68
Freetown|8.48|-13.23
Fukuoka|33.59|130.40
Gaborone|-24.65|25.91
Gdansk|54.35|18.65
Geneva|46.20|6.14
Genoa|44.41|8.93
Ghent|51.05|3.72
Gibraltar|36.14|-5.35
Glasgow|55.86|-4.25
Gothenburg|57.71|11.97
Granada|37.18|-3.60
Graz|47.07|15.44
Guadalajara|20.67|-103.35
Guangzhou|23.13|113.26
Guatemala City|14.63|-90.51
Guayaquil|-2.19|-79.89
Halifax|44.65|-63.58
Hamburg|53.55|9.99
Hangzhou|30.27|120.16
Hanoi|21.03|105.85
Hanover|52.38|9.73
Harare|-17.83|31.05
Harbin|45.80|126.53
Havana|23.11|-82.37
Heidelberg|49.40|8.67
Helsinki|60.17|24.94
Hiroshima|34.39|132.46
Ho Chi Minh City|10.82|106.63
Hobart|-42.88|147.33
Hong Kong|22.32|114.17
Honolulu|21.31|-157.86
Houston|29.76|-95.37
Hyderabad|17.39|78.49
Ibiza|38.91|1.43
Indianapolis|39.77|-86.16
Innsbruck|47.27|11.40
Islamabad|33.68|73.05
Istanbul|41.01|28.98
Izmir|38.42|27.14
Jacksonville|30.33|-81.66
Jaipur|26.91|75.79
Jakarta|-6.21|106.85
Jeddah|21.49|39.19
Jerusalem|31.77|35.21
Johannesburg|-26.20|28.05
Kabul|34.56|69.21
Kampala|0.35|32.58
Kansas City|39.10|-94.58
Karachi|24.86|67.01
Kathmandu|27.72|85.32
Kaunas|54.90|23.89
Kazan|55.80|49.11
Khartoum|15.50|32.56
Kigali|-1.94|30.06
Kingston|17.97|-76.79
Kinshasa|-4.44|15.27
Kobe|34.69|135.20
Kolkata|22.57|88.36
Krakow|50.06|19.94
Kuala Lumpur|3.14|101.69
Kuwait City|29.38|47.99
Kyiv|50.45|30.52
Kyoto|35.01|135.77
La Paz|-16.50|-68.15
Lagos|6.52|3.38
Lahore|31.55|74.34
Las Vegas|36.17|-115.14
Lausanne|46.52|6.63
Leeds|53.80|-1.55
Leipzig|51.34|12.37
Lille|50.63|3.06
Lima|-12.05|-77.04
Lisbon|38.72|-9.14
Liverpool|53.41|-2.98
Ljubljana|46.06|14.51
Lome|6.13|1.22
London|51.51|-0.13
Los Angeles|34.05|-118.24
Luanda|-8.84|13.23
Lusaka|-15.39|28.32
Luxembourg|49.61|6.13
Lviv|49.84|24.03
Lyon|45.76|4.84
Macau|22.20|113.54
Madrid|40.42|-3.70
Malaga|36.72|-4.42
Male|4.18|73.51
Malmo|55.60|13.00
Managua|12.11|-86.24
Manchester|53.48|-2.24
Manila|14.60|120.98
Maputo|-25.97|32.57
Marrakesh|31.63|-7.99
Marseille|43.30|5.37
Mecca|21.39|39.86
Medan|3.60|98.67
Medellin|6.24|-75.58
Melbourne|-37.81|144.96
Memphis|35.15|-90.05
Mexico City|19.43|-99.13
Miami|25.76|-80.19
Milan|45.46|9.19
Milwaukee|43.04|-87.91
Minneapolis|44.98|-93.27
Minsk|53.90|27.56
Mogadishu|2.05|45.32
Mombasa|-4.04|39.67
Monaco|43.74|7.42
Monrovia|6.30|-10.80
Montevideo|-34.90|-56.16
Monterrey|25.69|-100.32
Montreal|45.50|-73.57
Moscow|55.76|37.62
Mumbai|19.08|72.88
Munich|48.14|11.58
Muscat|23.59|58.41
Nagoya|35.18|136.91
Nairobi|-1.29|36.82
Nanjing|32.06|118.80
Nantes|47.22|-1.55
Naples|40.85|14.27
Nashville|36.16|-86.78
Nassau|25.05|-77.35
Ndjamena|12.13|15.06
New Orleans|29.95|-90.07
New York|40.71|-74.01
Newcastle|54.98|-1.62
Niamey|13.51|2.13
Nice|43.70|7.27
Nicosia|35.19|33.38
Nouakchott|18.08|-15.98
Novosibirsk|55.01|82.93
Nuremberg|49.45|11.08
Oakland|37.80|-122.27
Odesa|46.48|30.72
Oklahoma City|35.47|-97.52
Omaha|41.26|-95.93
Orlando|28.54|-81.38
Osaka|34.69|135.50
Oslo|59.91|10.75
Ottawa|45.42|-75.70
Ouagadougou|12.37|-1.52
Oxford|51.75|-1.26
Palermo|38.12|13.36
Palma|39.57|2.65
Panama City|8.98|-79.52
Paris|48.86|2.35
Perth|-31.95|115.86
Philadelphia|39.95|-75.17
Phnom Penh|11.56|104.92
Phoenix|33.45|-112.07
Pisa|43.72|10.40
Pittsburgh|40.44|-80.00
Port Louis|-20.16|57.50
Port Moresby|-9.44|147.18
Port-au-Prince|18.54|-72.34
Portland|45.52|-122.68
Porto|41.15|-8.61
Porto Alegre|-30.03|-51.23
Prague|50.08|14.44
Pretoria|-25.75|28.19
Puebla|19.04|-98.21
Pune|18.52|73.86
Pyongyang|39.04|125.76
Quebec City|46.81|-71.21
Quito|-0.18|-78.47
Rabat|34.02|-6.84
Raleigh|35.78|-78.64
Recife|-8.05|-34.88
Reykjavik|64.15|-21.94
Riga|56.95|24.11
Rio de Janeiro|-22.91|-43.17
Riyadh|24.71|46.68
Rome|41.90|12.50
Rosario|-32.94|-60.65
Rotterdam|51.92|4.48
Sacramento|38.58|-121.49
Saint Petersburg|59.93|30.34
Salt Lake City|40.76|-111.89
Salvador|-12.97|-38.50
Salzburg|47.81|13.04
San Antonio|29.42|-98.49
San Diego|32.72|-117.16
San Francisco|37.77|-122.42
San Jose|9.93|-84.08
San Juan|18.47|-66.11
San Sebastian|43.32|-1.98
Sana'a|15.37|44.19
Santiago|-33.45|-70.67
Santo Domingo|18.49|-69.93
Sao Paulo|-23.55|-46.63
Sapporo|43.06|141.35
Sarajevo|43.86|18.41
Seattle|47.61|-122.33
Sendai|38.27|140.87
Seoul|37.57|126.98
Seville|37.39|-5.98
Shanghai|31.23|121.47
Shenzhen|22.54|114.06
Siena|43.32|11.33
Singapore|1.35|103.82
Skopje|42.00|21.43
Sofia|42.70|23.32
Split|43.51|16.44
St. Louis|38.63|-90.20
Stockholm|59.33|18.07
Strasbourg|48.57|7.75
Stuttgart|48.78|9.18
Surabaya|-7.25|112.75
Suzhou|31.30|120.59
Sydney|-33.87|151.21
Taipei|25.03|121.57
Tallinn|59.44|24.75
Tampa|27.95|-82.46
Tangier|35.76|-5.83
Tashkent|41.30|69.24
Tbilisi|41.72|44.79
Tegucigalpa|14.07|-87.19
Tehran|35.69|51.39
Tel Aviv|32.09|34.78
The Hague|52.08|4.30
Thessaloniki|40.64|22.94
Tianjin|39.34|117.36
Tijuana|32.51|-117.04
Tirana|41.33|19.82
Tokyo|35.68|139.69
Toronto|43.65|-79.38
Toulouse|43.60|1.44
Trieste|45.65|13.78
Tripoli|32.89|13.19
Tucson|32.22|-110.97
Tunis|36.81|10.18
Turin|45.07|7.69
Ulaanbaatar|47.89|106.91
Utrecht|52.09|5.12
Valencia|39.47|-0.38
Valletta|35.90|14.51
Valparaiso|-33.05|-71.62
Vancouver|49.28|-123.12
Varanasi|25.32|82.97
Venice|45.44|12.32
Verona|45.44|10.99
Victoria|48.43|-123.37
Vienna|48.21|16.37
Vientiane|17.97|102.63
Vilnius|54.69|25.28
Vladivostok|43.12|131.89
Warsaw|52.23|21.01
Washington DC|38.91|-77.04
Wellington|-41.29|174.78
Windhoek|-22.56|17.08
Winnipeg|49.90|-97.14
Wroclaw|51.11|17.04
Wuhan|30.59|114.31
Xi'an|34.34|108.94
Yangon|16.87|96.20
Yaounde|3.87|11.52
Yekaterinburg|56.84|60.61
Yerevan|40.18|44.51
Yokohama|35.44|139.64
Zagreb|45.81|15.98
Zanzibar|-6.16|39.19
Zurich|47.38|8.54
`;

/** name → [latitude, longitude] */
export const GAZETTEER_COORDS = new Map<string, [number, number]>(
  RAW.trim()
    .split("\n")
    .map((line) => {
      const [name, lat, lng] = line.split("|");
      return [name, [Number(lat), Number(lng)]];
    }),
);

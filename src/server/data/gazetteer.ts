/**
 * Reference list of world cities used only to recognise guesses: a known city
 * that is wrong costs a view; an unrecognised word does not. Format:
 * "Name;Alias;Alias|Country". Challenge cities are merged in automatically.
 */
const RAW_CITIES = `
Aarhus|Denmark
Aberdeen|United Kingdom
Abidjan|Ivory Coast
Abu Dhabi|United Arab Emirates
Abuja|Nigeria
Acapulco|Mexico
Accra|Ghana
Adana|Turkey
Addis Ababa|Ethiopia
Adelaide|Australia
Agra|India
Ahmedabad|India
Albuquerque|United States
Aleppo|Syria
Alexandria|Egypt
Algiers|Algeria
Almaty|Kazakhstan
Amman|Jordan
Amsterdam|Netherlands
Anchorage|United States
Ankara|Turkey
Antalya|Turkey
Antananarivo|Madagascar
Antwerp|Belgium
Asmara|Eritrea
Astana|Kazakhstan
Asuncion|Paraguay
Athens|Greece
Atlanta|United States
Auckland|New Zealand
Austin|United States
Baghdad|Iraq
Baku|Azerbaijan
Bali;Denpasar|Indonesia
Baltimore|United States
Bamako|Mali
Bandung|Indonesia
Bangalore;Bengaluru|India
Bangkok|Thailand
Banjul|Gambia
Barcelona|Spain
Bari|Italy
Basel|Switzerland
Beijing;Peking|China
Beirut|Lebanon
Belfast|United Kingdom
Belgrade|Serbia
Belo Horizonte|Brazil
Bergen|Norway
Berlin|Germany
Bern|Switzerland
Bilbao|Spain
Birmingham|United Kingdom
Bishkek|Kyrgyzstan
Bogota|Colombia
Bologna|Italy
Bonn|Germany
Bordeaux|France
Boston|United States
Bratislava|Slovakia
Brasilia|Brazil
Brazzaville|Republic of the Congo
Bremen|Germany
Brisbane|Australia
Bristol|United Kingdom
Brno|Czech Republic
Bruges;Brugge|Belgium
Brussels;Bruxelles|Belgium
Bucharest|Romania
Budapest|Hungary
Buenos Aires|Argentina
Buffalo|United States
Busan;Pusan|South Korea
Cairo|Egypt
Calgary|Canada
Cali|Colombia
Cambridge|United Kingdom
Canberra|Australia
Cancun|Mexico
Cannes|France
Cape Town|South Africa
Caracas|Venezuela
Cardiff|United Kingdom
Cartagena|Colombia
Casablanca|Morocco
Charleston|United States
Charlotte|United States
Chengdu|China
Chennai;Madras|India
Chiang Mai|Thailand
Chicago|United States
Chongqing|China
Christchurch|New Zealand
Cincinnati|United States
Cleveland|United States
Cologne;Koln|Germany
Colombo|Sri Lanka
Columbus|United States
Conakry|Guinea
Copenhagen;Kobenhavn|Denmark
Cordoba|Argentina
Cork|Ireland
Curitiba|Brazil
Cusco;Cuzco|Peru
Dakar|Senegal
Dalian|China
Dallas|United States
Damascus|Syria
Da Nang|Vietnam
Dar es Salaam|Tanzania
Darwin|Australia
Delhi;New Delhi|India
Denver|United States
Detroit|United States
Dhaka|Bangladesh
Doha|Qatar
Dortmund|Germany
Dresden|Germany
Dubai|United Arab Emirates
Dublin|Ireland
Dubrovnik|Croatia
Durban|South Africa
Dusseldorf|Germany
Edinburgh|United Kingdom
Edmonton|Canada
Eindhoven|Netherlands
El Paso|United States
Florence;Firenze|Italy
Fortaleza|Brazil
Frankfurt|Germany
Freetown|Sierra Leone
Fukuoka|Japan
Gaborone|Botswana
Gdansk|Poland
Geneva|Switzerland
Genoa;Genova|Italy
Ghent|Belgium
Gibraltar|United Kingdom
Glasgow|United Kingdom
Gothenburg;Goteborg|Sweden
Granada|Spain
Graz|Austria
Guadalajara|Mexico
Guangzhou;Canton|China
Guatemala City|Guatemala
Guayaquil|Ecuador
Halifax|Canada
Hamburg|Germany
Hangzhou|China
Hanoi|Vietnam
Hanover;Hannover|Germany
Harare|Zimbabwe
Harbin|China
Havana|Cuba
Heidelberg|Germany
Helsinki|Finland
Hiroshima|Japan
Ho Chi Minh City;Saigon|Vietnam
Hobart|Australia
Hong Kong|China
Honolulu|United States
Houston|United States
Hyderabad|India
Ibiza|Spain
Indianapolis|United States
Innsbruck|Austria
Islamabad|Pakistan
Istanbul|Turkey
Izmir|Turkey
Jacksonville|United States
Jaipur|India
Jakarta|Indonesia
Jeddah|Saudi Arabia
Jerusalem|Israel
Johannesburg|South Africa
Kabul|Afghanistan
Kampala|Uganda
Kansas City|United States
Karachi|Pakistan
Kathmandu|Nepal
Kaunas|Lithuania
Kazan|Russia
Khartoum|Sudan
Kigali|Rwanda
Kingston|Jamaica
Kinshasa|Democratic Republic of the Congo
Kobe|Japan
Kolkata;Calcutta|India
Krakow|Poland
Kuala Lumpur|Malaysia
Kuwait City|Kuwait
Kyiv;Kiev|Ukraine
Kyoto|Japan
La Paz|Bolivia
Lagos|Nigeria
Lahore|Pakistan
Las Vegas|United States
Lausanne|Switzerland
Leeds|United Kingdom
Leipzig|Germany
Lille|France
Lima|Peru
Lisbon;Lisboa|Portugal
Liverpool|United Kingdom
Ljubljana|Slovenia
Lome|Togo
London|United Kingdom
Los Angeles|United States
Luanda|Angola
Lusaka|Zambia
Luxembourg|Luxembourg
Lviv|Ukraine
Lyon|France
Macau;Macao|China
Madrid|Spain
Malaga|Spain
Male|Maldives
Malmo|Sweden
Managua|Nicaragua
Manchester|United Kingdom
Manila|Philippines
Maputo|Mozambique
Marrakesh;Marrakech|Morocco
Marseille;Marseilles|France
Mecca;Makkah|Saudi Arabia
Medan|Indonesia
Medellin|Colombia
Melbourne|Australia
Memphis|United States
Mexico City|Mexico
Miami|United States
Milan;Milano|Italy
Milwaukee|United States
Minneapolis|United States
Minsk|Belarus
Mogadishu|Somalia
Mombasa|Kenya
Monaco;Monte Carlo|Monaco
Monrovia|Liberia
Montevideo|Uruguay
Monterrey|Mexico
Montreal|Canada
Moscow|Russia
Mumbai;Bombay|India
Munich;Munchen|Germany
Muscat|Oman
Nagoya|Japan
Nairobi|Kenya
Nanjing|China
Nantes|France
Naples;Napoli|Italy
Nashville|United States
Nassau|Bahamas
Ndjamena|Chad
New Orleans|United States
New York;New York City;NYC|United States
Newcastle|United Kingdom
Niamey|Niger
Nice|France
Nicosia|Cyprus
Nouakchott|Mauritania
Novosibirsk|Russia
Nuremberg;Nurnberg|Germany
Oakland|United States
Odesa;Odessa|Ukraine
Oklahoma City|United States
Omaha|United States
Orlando|United States
Osaka|Japan
Oslo|Norway
Ottawa|Canada
Ouagadougou|Burkina Faso
Oxford|United Kingdom
Palermo|Italy
Palma;Palma de Mallorca|Spain
Panama City|Panama
Paris|France
Perth|Australia
Philadelphia|United States
Phnom Penh|Cambodia
Phoenix|United States
Pisa|Italy
Pittsburgh|United States
Port Louis|Mauritius
Port Moresby|Papua New Guinea
Port-au-Prince|Haiti
Portland|United States
Porto;Oporto|Portugal
Porto Alegre|Brazil
Prague;Praha|Czech Republic
Pretoria|South Africa
Puebla|Mexico
Pune|India
Pyongyang|North Korea
Quebec City;Quebec|Canada
Quito|Ecuador
Rabat|Morocco
Raleigh|United States
Recife|Brazil
Reykjavik|Iceland
Riga|Latvia
Rio de Janeiro;Rio|Brazil
Riyadh|Saudi Arabia
Rome;Roma|Italy
Rosario|Argentina
Rotterdam|Netherlands
Sacramento|United States
Saint Petersburg;Petersburg;Leningrad|Russia
Salt Lake City|United States
Salvador|Brazil
Salzburg|Austria
San Antonio|United States
San Diego|United States
San Francisco;SF|United States
San Jose|Costa Rica
San Juan|Puerto Rico
San Sebastian;Donostia|Spain
Sana'a;Sanaa|Yemen
Santiago|Chile
Santo Domingo|Dominican Republic
Sao Paulo|Brazil
Sapporo|Japan
Sarajevo|Bosnia and Herzegovina
Seattle|United States
Sendai|Japan
Seoul|South Korea
Seville;Sevilla|Spain
Shanghai|China
Shenzhen|China
Siena|Italy
Singapore|Singapore
Skopje|North Macedonia
Sofia|Bulgaria
Split|Croatia
St. Louis|United States
Stockholm|Sweden
Strasbourg|France
Stuttgart|Germany
Surabaya|Indonesia
Suzhou|China
Sydney|Australia
Taipei|Taiwan
Tallinn|Estonia
Tampa|United States
Tangier;Tangiers|Morocco
Tashkent|Uzbekistan
Tbilisi|Georgia
Tegucigalpa|Honduras
Tehran;Teheran|Iran
Tel Aviv|Israel
The Hague;Den Haag|Netherlands
Thessaloniki|Greece
Tianjin|China
Tijuana|Mexico
Tirana|Albania
Tokyo|Japan
Toronto|Canada
Toulouse|France
Trieste|Italy
Tripoli|Libya
Tucson|United States
Tunis|Tunisia
Turin;Torino|Italy
Ulaanbaatar;Ulan Bator|Mongolia
Utrecht|Netherlands
Valencia|Spain
Valletta|Malta
Valparaiso|Chile
Vancouver|Canada
Varanasi|India
Venice;Venezia|Italy
Verona|Italy
Victoria|Canada
Vienna;Wien|Austria
Vientiane|Laos
Vilnius|Lithuania
Vladivostok|Russia
Warsaw;Warszawa|Poland
Washington DC;Washington;DC|United States
Wellington|New Zealand
Windhoek|Namibia
Winnipeg|Canada
Wroclaw|Poland
Wuhan|China
Xi'an;Xian|China
Yangon;Rangoon|Myanmar
Yaounde|Cameroon
Yekaterinburg|Russia
Yerevan|Armenia
Yokohama|Japan
Zagreb|Croatia
Zanzibar;Stone Town|Tanzania
Zurich|Switzerland
`;

export const COUNTRIES = `Afghanistan Albania Algeria Andorra Angola Argentina Armenia Australia Austria Azerbaijan Bahamas Bahrain Bangladesh Belarus Belgium Belize Benin Bhutan Bolivia Botswana Brazil Brunei Bulgaria Cambodia Cameroon Canada Chad Chile China Colombia Croatia Cuba Cyprus Czechia Denmark Ecuador Egypt England Eritrea Estonia Ethiopia Fiji Finland France Gabon Georgia Germany Ghana Greece Guatemala Guinea Haiti Honduras Hungary Iceland India Indonesia Iran Iraq Ireland Israel Italy Jamaica Japan Jordan Kazakhstan Kenya Kosovo Kuwait Kyrgyzstan Laos Latvia Lebanon Liberia Libya Lithuania Madagascar Malawi Malaysia Maldives Mali Malta Mauritania Mauritius Mexico Moldova Mongolia Montenegro Morocco Mozambique Myanmar Namibia Nepal Netherlands Nicaragua Niger Nigeria Norway Oman Pakistan Palestine Panama Paraguay Peru Philippines Poland Portugal Qatar Romania Russia Rwanda Scotland Senegal Serbia Slovakia Slovenia Somalia Spain Sudan Suriname Sweden Switzerland Syria Taiwan Tajikistan Tanzania Thailand Togo Tunisia Turkey Turkmenistan Uganda Ukraine Uruguay Uzbekistan Venezuela Vietnam Wales Yemen Zambia Zimbabwe`
  .split(" ")
  .concat([
    "Bosnia and Herzegovina",
    "Burkina Faso",
    "Costa Rica",
    "Czech Republic",
    "Democratic Republic of the Congo",
    "Dominican Republic",
    "El Salvador",
    "Holland",
    "Ivory Coast",
    "New Zealand",
    "North Korea",
    "North Macedonia",
    "Papua New Guinea",
    "Puerto Rico",
    "Saudi Arabia",
    "Sierra Leone",
    "South Africa",
    "South Korea",
    "Sri Lanka",
    "Great Britain",
    "United Arab Emirates",
    "UAE",
    "United Kingdom",
    "UK",
    "United States",
    "USA",
    "America",
  ]);

export interface GazetteerCity {
  name: string;
  aliases: string[];
  country: string;
}

export const GAZETTEER: GazetteerCity[] = RAW_CITIES.trim()
  .split("\n")
  .map((line) => {
    const [names, country] = line.split("|");
    const [name, ...aliases] = names.split(";");
    return { name, aliases, country };
  });

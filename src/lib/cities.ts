export interface City {
  id: string
  name: string
  country: string
  timeZone: string
}

// Built-in list of cities with their IANA time zone (so midnight is always DST-correct).
// Format: id|name|country|timeZone
const RAW = `
port-au-prince|Port-au-Prince|Haiti|America/Port-au-Prince
new-york|New York|United States|America/New_York
los-angeles|Los Angeles|United States|America/Los_Angeles
chicago|Chicago|United States|America/Chicago
denver|Denver|United States|America/Denver
phoenix|Phoenix|United States|America/Phoenix
honolulu|Honolulu|United States|Pacific/Honolulu
anchorage|Anchorage|United States|America/Anchorage
miami|Miami|United States|America/New_York
boston|Boston|United States|America/New_York
washington|Washington, D.C.|United States|America/New_York
houston|Houston|United States|America/Chicago
detroit|Detroit|United States|America/Detroit
seattle|Seattle|United States|America/Los_Angeles
san-francisco|San Francisco|United States|America/Los_Angeles
las-vegas|Las Vegas|United States|America/Los_Angeles
toronto|Toronto|Canada|America/Toronto
montreal|Montreal|Canada|America/Toronto
vancouver|Vancouver|Canada|America/Vancouver
calgary|Calgary|Canada|America/Edmonton
ottawa|Ottawa|Canada|America/Toronto
winnipeg|Winnipeg|Canada|America/Winnipeg
halifax|Halifax|Canada|America/Halifax
mexico-city|Mexico City|Mexico|America/Mexico_City
guadalajara|Guadalajara|Mexico|America/Mexico_City
monterrey|Monterrey|Mexico|America/Monterrey
havana|Havana|Cuba|America/Havana
kingston|Kingston|Jamaica|America/Jamaica
santo-domingo|Santo Domingo|Dominican Republic|America/Santo_Domingo
san-juan|San Juan|Puerto Rico|America/Puerto_Rico
port-of-spain|Port of Spain|Trinidad and Tobago|America/Port_of_Spain
bridgetown|Bridgetown|Barbados|America/Barbados
nassau|Nassau|Bahamas|America/Nassau
panama-city|Panama City|Panama|America/Panama
san-jose-cr|San José|Costa Rica|America/Costa_Rica
managua|Managua|Nicaragua|America/Managua
tegucigalpa|Tegucigalpa|Honduras|America/Tegucigalpa
san-salvador|San Salvador|El Salvador|America/El_Salvador
guatemala-city|Guatemala City|Guatemala|America/Guatemala
bogota|Bogotá|Colombia|America/Bogota
caracas|Caracas|Venezuela|America/Caracas
quito|Quito|Ecuador|America/Guayaquil
lima|Lima|Peru|America/Lima
la-paz|La Paz|Bolivia|America/La_Paz
santiago|Santiago|Chile|America/Santiago
buenos-aires|Buenos Aires|Argentina|America/Argentina/Buenos_Aires
montevideo|Montevideo|Uruguay|America/Montevideo
asuncion|Asunción|Paraguay|America/Asuncion
brasilia|Brasília|Brazil|America/Sao_Paulo
sao-paulo|São Paulo|Brazil|America/Sao_Paulo
rio-de-janeiro|Rio de Janeiro|Brazil|America/Sao_Paulo
salvador-br|Salvador|Brazil|America/Bahia
fortaleza|Fortaleza|Brazil|America/Fortaleza
manaus|Manaus|Brazil|America/Manaus
recife|Recife|Brazil|America/Recife
london|London|United Kingdom|Europe/London
manchester|Manchester|United Kingdom|Europe/London
glasgow|Glasgow|United Kingdom|Europe/London
dublin|Dublin|Ireland|Europe/Dublin
lisbon|Lisbon|Portugal|Europe/Lisbon
porto|Porto|Portugal|Europe/Lisbon
madrid|Madrid|Spain|Europe/Madrid
barcelona|Barcelona|Spain|Europe/Madrid
seville|Seville|Spain|Europe/Madrid
paris|Paris|France|Europe/Paris
lyon|Lyon|France|Europe/Paris
marseille|Marseille|France|Europe/Paris
brussels|Brussels|Belgium|Europe/Brussels
amsterdam|Amsterdam|Netherlands|Europe/Amsterdam
rotterdam|Rotterdam|Netherlands|Europe/Amsterdam
berlin|Berlin|Germany|Europe/Berlin
munich|Munich|Germany|Europe/Berlin
frankfurt|Frankfurt|Germany|Europe/Berlin
hamburg|Hamburg|Germany|Europe/Berlin
zurich|Zürich|Switzerland|Europe/Zurich
geneva|Geneva|Switzerland|Europe/Zurich
vienna|Vienna|Austria|Europe/Vienna
rome|Rome|Italy|Europe/Rome
milan|Milan|Italy|Europe/Rome
naples|Naples|Italy|Europe/Rome
prague|Prague|Czechia|Europe/Prague
warsaw|Warsaw|Poland|Europe/Warsaw
budapest|Budapest|Hungary|Europe/Budapest
copenhagen|Copenhagen|Denmark|Europe/Copenhagen
stockholm|Stockholm|Sweden|Europe/Stockholm
oslo|Oslo|Norway|Europe/Oslo
helsinki|Helsinki|Finland|Europe/Helsinki
reykjavik|Reykjavík|Iceland|Atlantic/Reykjavik
athens|Athens|Greece|Europe/Athens
bucharest|Bucharest|Romania|Europe/Bucharest
sofia|Sofia|Bulgaria|Europe/Sofia
belgrade|Belgrade|Serbia|Europe/Belgrade
zagreb|Zagreb|Croatia|Europe/Zagreb
ljubljana|Ljubljana|Slovenia|Europe/Ljubljana
sarajevo|Sarajevo|Bosnia and Herzegovina|Europe/Sarajevo
skopje|Skopje|North Macedonia|Europe/Skopje
tirana|Tirana|Albania|Europe/Tirane
kyiv|Kyiv|Ukraine|Europe/Kyiv
minsk|Minsk|Belarus|Europe/Minsk
moscow|Moscow|Russia|Europe/Moscow
st-petersburg|Saint Petersburg|Russia|Europe/Moscow
istanbul|Istanbul|Türkiye|Europe/Istanbul
ankara|Ankara|Türkiye|Europe/Istanbul
riga|Riga|Latvia|Europe/Riga
vilnius|Vilnius|Lithuania|Europe/Vilnius
tallinn|Tallinn|Estonia|Europe/Tallinn
tel-aviv|Tel Aviv|Israel|Asia/Jerusalem
jerusalem|Jerusalem|Israel|Asia/Jerusalem
beirut|Beirut|Lebanon|Asia/Beirut
damascus|Damascus|Syria|Asia/Damascus
amman|Amman|Jordan|Asia/Amman
riyadh|Riyadh|Saudi Arabia|Asia/Riyadh
jeddah|Jeddah|Saudi Arabia|Asia/Riyadh
dubai|Dubai|United Arab Emirates|Asia/Dubai
abu-dhabi|Abu Dhabi|United Arab Emirates|Asia/Dubai
doha|Doha|Qatar|Asia/Qatar
kuwait-city|Kuwait City|Kuwait|Asia/Kuwait
manama|Manama|Bahrain|Asia/Bahrain
muscat|Muscat|Oman|Asia/Muscat
tehran|Tehran|Iran|Asia/Tehran
baghdad|Baghdad|Iraq|Asia/Baghdad
baku|Baku|Azerbaijan|Asia/Baku
tbilisi|Tbilisi|Georgia|Asia/Tbilisi
Yerevan|Yerevan|Armenia|Asia/Yerevan
kabul|Kabul|Afghanistan|Asia/Kabul
karachi|Karachi|Pakistan|Asia/Karachi
lahore|Lahore|Pakistan|Asia/Karachi
islamabad|Islamabad|Pakistan|Asia/Karachi
delhi|New Delhi|India|Asia/Kolkata
mumbai|Mumbai|India|Asia/Kolkata
kolkata|Kolkata|India|Asia/Kolkata
chennai|Chennai|India|Asia/Kolkata
bengaluru|Bengaluru|India|Asia/Kolkata
hyderabad|Hyderabad|India|Asia/Kolkata
kathmandu|Kathmandu|Nepal|Asia/Kathmandu
dhaka|Dhaka|Bangladesh|Asia/Dhaka
colombo|Colombo|Sri Lanka|Asia/Colombo
yangon|Yangon|Myanmar|Asia/Yangon
bangkok|Bangkok|Thailand|Asia/Bangkok
hanoi|Hanoi|Vietnam|Asia/Ho_Chi_Minh
ho-chi-minh|Ho Chi Minh City|Vietnam|Asia/Ho_Chi_Minh
phnom-penh|Phnom Penh|Cambodia|Asia/Phnom_Penh
vientiane|Vientiane|Laos|Asia/Vientiane
kuala-lumpur|Kuala Lumpur|Malaysia|Asia/Kuala_Lumpur
singapore|Singapore|Singapore|Asia/Singapore
jakarta|Jakarta|Indonesia|Asia/Jakarta
bali|Denpasar (Bali)|Indonesia|Asia/Makassar
surabaya|Surabaya|Indonesia|Asia/Jakarta
manila|Manila|Philippines|Asia/Manila
hong-kong|Hong Kong|Hong Kong|Asia/Hong_Kong
macau|Macau|Macau|Asia/Macau
taipei|Taipei|Taiwan|Asia/Taipei
shanghai|Shanghai|China|Asia/Shanghai
beijing|Beijing|China|Asia/Shanghai
shenzhen|Shenzhen|China|Asia/Shanghai
guangzhou|Guangzhou|China|Asia/Shanghai
chengdu|Chengdu|China|Asia/Shanghai
seoul|Seoul|South Korea|Asia/Seoul
busan|Busan|South Korea|Asia/Seoul
tokyo|Tokyo|Japan|Asia/Tokyo
osaka|Osaka|Japan|Asia/Tokyo
kyoto|Kyoto|Japan|Asia/Tokyo
sapporo|Sapporo|Japan|Asia/Tokyo
ulaanbaatar|Ulaanbaatar|Mongolia|Asia/Ulaanbaatar
perth|Perth|Australia|Australia/Perth
darwin|Darwin|Australia|Australia/Darwin
adelaide|Adelaide|Australia|Australia/Adelaide
brisbane|Brisbane|Australia|Australia/Brisbane
sydney|Sydney|Australia|Australia/Sydney
melbourne|Melbourne|Australia|Australia/Melbourne
canberra|Canberra|Australia|Australia/Sydney
hobart|Hobart|Australia|Australia/Hobart
auckland|Auckland|New Zealand|Pacific/Auckland
wellington|Wellington|New Zealand|Pacific/Auckland
christchurch|Christchurch|New Zealand|Pacific/Auckland
suva|Suva|Fiji|Pacific/Fiji
noumea|Nouméa|New Caledonia|Pacific/Noumea
papeete|Papeete|French Polynesia|Pacific/Tahiti
apia|Apia|Samoa|Pacific/Apia
tongatapu|Nuku'alofa|Tonga|Pacific/Tongatapu
cape-town|Cape Town|South Africa|Africa/Johannesburg
johannesburg|Johannesburg|South Africa|Africa/Johannesburg
durban|Durban|South Africa|Africa/Johannesburg
cairo|Cairo|Egypt|Africa/Cairo
alexandria|Alexandria|Egypt|Africa/Cairo
casablanca|Casablanca|Morocco|Africa/Casablanca
rabat|Rabat|Morocco|Africa/Casablanca
marrakesh|Marrakesh|Morocco|Africa/Casablanca
algiers|Algiers|Algeria|Africa/Algiers
tunis|Tunis|Tunisia|Africa/Tunis
tripoli|Tripoli|Libya|Africa/Tripoli
lagos|Lagos|Nigeria|Africa/Lagos
abuja|Abuja|Nigeria|Africa/Lagos
accra|Accra|Ghana|Africa/Accra
abidjan|Abidjan|Côte d'Ivoire|Africa/Abidjan
dakar|Dakar|Senegal|Africa/Dakar
bamako|Bamako|Mali|Africa/Bamako
conakry|Conakry|Guinea|Africa/Conakry
freetown|Freetown|Sierra Leone|Africa/Freetown
monrovia|Monrovia|Liberia|Africa/Monrovia
nairobi|Nairobi|Kenya|Africa/Nairobi
addis-ababa|Addis Ababa|Ethiopia|Africa/Addis_Ababa
dar-es-salaam|Dar es Salaam|Tanzania|Africa/Dar_es_Salaam
kampala|Kampala|Uganda|Africa/Kampala
kigali|Kigali|Rwanda|Africa/Kigali
kinshasa|Kinshasa|DR Congo|Africa/Kinshasa
luanda|Luanda|Angola|Africa/Luanda
harare|Harare|Zimbabwe|Africa/Harare
lusaka|Lusaka|Zambia|Africa/Lusaka
maputo|Maputo|Mozambique|Africa/Maputo
antananarivo|Antananarivo|Madagascar|Indian/Antananarivo
port-louis|Port Louis|Mauritius|Indian/Mauritius
`

function parse(): City[] {
  return RAW.trim()
    .split('\n')
    .map((line) => {
      const [id, name, country, timeZone] = line.split('|')
      return { id, name, country, timeZone }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const CITIES: City[] = parse()

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function findCity(id: string): City | undefined {
  return CITIES.find((city) => city.id === id)
}

/** Search by city or country name. Accents and case are ignored. */
export function searchCities(query: string, limit = 12): City[] {
  const q = normalize(query)
  if (!q) return CITIES.slice(0, limit)
  return CITIES.filter((city) => normalize(city.name).includes(q) || normalize(city.country).includes(q)).slice(0, limit)
}

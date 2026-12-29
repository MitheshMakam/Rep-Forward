// Regenerates src/data/indianFoods.json.
// Values are original, approximate per-portion planning estimates for home-style dishes,
// informed by NIN IFCT 2017 ingredient composition. They are NOT lab measurements.
import { writeFileSync } from 'node:fs'

// id | name | aliases | unit | protein g | carb g | fat g | kcal | tags | quick chip
const ROWS = [
  ['dal', 'Dal', 'dal,daal,dhal,toor dal,moong dal,masoor dal,varan', '1 katori', [6, 9], [15, 22], [3, 6], [110, 170], 'veg,high-protein,hostel-easy', 1],
  ['roti', 'Roti', 'roti,rotis,chapati,chapatis,chapatti,phulka,poli', '1 medium', [2, 4], [15, 20], [1, 4], [80, 120], 'veg,hostel-easy', 1],
  ['rice', 'Cooked rice', 'rice,chawal,bhaat,steamed rice', '1 katori', [2, 4], [28, 36], [0, 1], [130, 170], 'veg,hostel-easy', 1],
  ['poha', 'Poha', 'poha,pohe,kanda poha', '1 plate', [4, 7], [35, 48], [6, 11], [220, 320], 'veg,hostel-easy', 1],
  ['upma', 'Upma', 'upma,uppit', '1 plate', [5, 8], [34, 46], [7, 12], [220, 320], 'veg', 0],
  ['idli', 'Idli', 'idli,idlis,idly', '2 pieces', [3, 5], [22, 28], [0, 2], [110, 150], 'veg,hostel-easy', 0],
  ['sambar', 'Sambar', 'sambar,sambhar', '1 katori', [3, 6], [12, 18], [2, 5], [80, 130], 'veg', 0],
  ['idli-sambar', 'Idli sambar', 'idli sambar,idli sambhar,idli-sambar', '2 idli + 1 katori', [7, 10], [35, 45], [3, 6], [200, 280], 'veg,hostel-easy', 1],
  ['dosa', 'Dosa', 'dosa,dosas,plain dosa', '1 medium', [3, 5], [25, 34], [3, 8], [140, 220], 'veg', 0],
  ['masala-dosa', 'Masala dosa', 'masala dosa', '1 dosa', [6, 8], [50, 65], [10, 16], [320, 440], 'veg', 0],
  ['paneer-bhurji', 'Paneer bhurji', 'paneer bhurji,bhurji paneer', '1 katori', [12, 18], [4, 8], [15, 22], [200, 280], 'veg,high-protein', 1],
  ['paneer', 'Paneer', 'paneer,cottage cheese', '50 g', [8, 10], [1, 3], [10, 13], [130, 165], 'veg,high-protein', 0],
  ['palak-paneer', 'Palak paneer', 'palak paneer', '1 katori', [9, 14], [6, 10], [14, 20], [200, 270], 'veg,high-protein', 0],
  ['egg', 'Boiled egg', 'egg,eggs,boiled egg,boiled eggs,anda', '1 egg', [6, 7], [0, 1], [5, 6], [70, 80], 'egg,high-protein,hostel-easy', 1],
  ['omelette', 'Omelette', 'omelette,omelet', '2 eggs', [12, 14], [1, 3], [12, 18], [170, 240], 'egg,high-protein,hostel-easy', 0],
  ['egg-bhurji', 'Egg bhurji', 'egg bhurji,anda bhurji', '2 eggs', [12, 15], [3, 6], [13, 18], [190, 250], 'egg,high-protein', 0],
  ['curd', 'Curd', 'curd,dahi,yogurt,yoghurt', '1 katori', [4, 6], [6, 9], [4, 7], [80, 120], 'veg,hostel-easy', 1],
  ['greek-yogurt', 'Hung curd', 'hung curd,greek yogurt', '1 katori', [10, 14], [6, 9], [4, 8], [110, 160], 'veg,high-protein', 0],
  ['buttermilk', 'Buttermilk', 'buttermilk,chaas,chhaas,taak', '1 glass', [2, 4], [3, 6], [1, 3], [30, 60], 'veg,hostel-easy', 0],
  ['milk', 'Milk', 'milk,doodh', '1 glass', [7, 9], [10, 13], [6, 9], [130, 170], 'veg,high-protein,hostel-easy', 1],
  ['whey', 'Whey protein', 'whey,protein shake,whey protein', '1 scoop', [20, 25], [2, 5], [1, 3], [110, 140], 'veg,high-protein', 0],
  ['chana', 'Chana masala', 'chana,chole,chickpeas,chana masala', '1 katori', [8, 11], [22, 30], [5, 9], [170, 240], 'veg,high-protein', 1],
  ['roasted-chana', 'Roasted chana', 'roasted chana,bhuna chana,chana snack', '1 handful', [6, 8], [15, 19], [1, 3], [100, 130], 'veg,high-protein,hostel-easy', 1],
  ['rajma', 'Rajma', 'rajma,kidney beans', '1 katori', [7, 10], [22, 30], [3, 7], [150, 220], 'veg,high-protein', 0],
  ['sprouts', 'Sprouts chaat', 'sprouts,sprout,moong sprouts,matki', '1 katori', [7, 10], [15, 22], [1, 3], [100, 140], 'veg,high-protein,hostel-easy', 1],
  ['soya', 'Soya chunks', 'soya,soya chunks,soy chunks,nutrela', '1 katori', [15, 20], [10, 16], [3, 7], [140, 200], 'veg,high-protein,hostel-easy', 1],
  ['tofu', 'Tofu', 'tofu', '100 g', [10, 14], [2, 4], [5, 8], [90, 130], 'veg,high-protein', 0],
  ['chicken-curry', 'Chicken curry', 'chicken curry,chicken gravy', '1 katori', [18, 24], [4, 8], [9, 16], [190, 280], 'nonveg,high-protein', 0],
  ['chicken', 'Grilled chicken', 'chicken,grilled chicken,chicken breast,tandoori chicken', '100 g', [24, 30], [0, 3], [3, 8], [140, 210], 'nonveg,high-protein', 0],
  ['fish', 'Fish curry', 'fish,fish curry,fish fry', '1 piece', [15, 20], [2, 6], [8, 14], [150, 230], 'nonveg,high-protein', 0],
  ['khichdi', 'Khichdi', 'khichdi,khichadi', '1 plate', [8, 12], [45, 60], [6, 11], [280, 390], 'veg,hostel-easy', 0],
  ['curd-rice', 'Curd rice', 'curd rice,dahi chawal,dahi rice', '1 plate', [7, 10], [42, 55], [6, 10], [260, 350], 'veg,hostel-easy', 0],
  ['paratha', 'Paratha', 'paratha,parantha,aloo paratha', '1 medium', [4, 7], [28, 38], [8, 14], [200, 300], 'veg', 0],
  ['thepla', 'Thepla', 'thepla,theplas', '1 piece', [3, 5], [16, 22], [4, 7], [110, 160], 'veg', 0],
  ['besan-chilla', 'Besan chilla', 'besan chilla,chilla,cheela', '1 medium', [6, 9], [15, 22], [5, 9], [130, 200], 'veg,high-protein,hostel-easy', 0],
  ['misal', 'Misal pav', 'misal,misal pav', '1 plate', [12, 17], [55, 75], [15, 25], [420, 580], 'veg', 0],
  ['vada-pav', 'Vada pav', 'vada pav,wada pav', '1 piece', [5, 8], [38, 48], [10, 18], [270, 370], 'veg', 0],
  ['samosa', 'Samosa', 'samosa,samosas', '1 piece', [3, 5], [22, 30], [12, 18], [220, 300], 'veg', 0],
  ['biryani', 'Biryani', 'biryani,chicken biryani,veg biryani', '1 plate', [10, 22], [65, 85], [14, 24], [450, 650], 'mixed', 0],
  ['sabzi', 'Vegetable sabzi', 'sabzi,sabji,bhaji,subzi', '1 katori', [2, 4], [8, 16], [5, 10], [90, 160], 'veg', 1],
  ['salad', 'Salad', 'salad,cucumber,kakdi', '1 bowl', [1, 2], [5, 10], [0, 1], [25, 50], 'veg,hostel-easy', 0],
  ['banana', 'Banana', 'banana,bananas,kela', '1 medium', [1, 2], [23, 28], [0, 1], [90, 120], 'veg,hostel-easy', 1],
  ['apple', 'Apple', 'apple,apples', '1 medium', [0, 1], [18, 25], [0, 1], [70, 100], 'veg,hostel-easy', 0],
  ['peanuts', 'Peanuts', 'peanuts,groundnuts,moongfali,shengdana', '1 handful', [6, 8], [4, 6], [13, 16], [160, 190], 'veg,hostel-easy', 0],
  ['maggi', 'Instant noodles', 'maggi,noodles,instant noodles', '1 pack', [6, 8], [42, 50], [12, 16], [300, 370], 'veg,hostel-easy', 0],
  ['chai', 'Chai', 'chai,tea', '1 cup', [1, 3], [10, 15], [2, 4], [60, 100], 'veg,hostel-easy', 0],
]

const out = ROWS.map(([id, name, aliases, unitLabel, proteinBandG, carbBandG, fatBandG, kcalBand, tags, chip]) => ({
  id, name, aliases: aliases.split(','), unitLabel, proteinBandG, carbBandG, fatBandG, kcalBand,
  tags: tags.split(','), quickChip: chip === 1,
}))
writeFileSync('src/data/indianFoods.json', JSON.stringify(out, null, 1))
console.log('wrote', out.length, 'foods')

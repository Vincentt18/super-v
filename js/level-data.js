window.createSuperVLevels = function() {
 const makeTileMap=(width,placements,height=11)=>{
  const rows=Array.from({length:height},()=>Array(width).fill('.'));
  for(const [row,start,tiles] of placements)for(let i=0;i<tiles.length&&start+i<width;i++)rows[row][start+i]=tiles[i];
  return rows.map(row=>row.join(''));
 };
 const floorTiles=(width,segments)=>{const row=Array(width).fill('.');for(const [start,count,tile='#'] of segments)for(let i=start;i<start+count&&i<width;i++)row[i]=tile;return row.join('')};
 const defs=[
  // Each realm: its first half shows the mechanics one at a time; the second half combines them, then a second rune and a guardian (the castle has the knight).
  {name:'RUINED DUNGEON',par:80,theme:'dungeon',boss:false,floor:228,width:2400,guardian:{title:'GATE WARDEN',hp:6,cool:1.5,patterns:[2,0],hue:140},map:makeTileMap(100,[[8,5,'====='],[7,15,'s'],[6,17,'======'],[7,20,'C'],[5,12,'XQ'],[8,25,'====='],[7,33,'A'],[5,36,'XQ'],[6,42,'======'],[7,48,'S'],[8,52,'===='],[3,31,'D'],[9,7,'^^'],[9,22,'^^'],[9,38,'^^'],[9,49,'^^'],[4,20,'B'],[4,39,'B'],[9,25,'R'],[7,50,'*'],[7,3,'ooo'],[8,53,'oo'],[6,57,'====='],[4,59,'B'],[5,57,'ooooo'],[7,59,'S'],[7,64,'A'],[9,67,'^^'],[7,70,'C'],[3,71,'D'],[9,76,'R'],[8,78,'===='],[5,79,'XQ'],[7,78,'oo'],[7,86,'==='],[6,86,'ooo'],[9,97,'G'],[10,0,floorTiles(100,[[0,12],[14,13],[29,13],[44,16],[62,10],[75,25]])]])},
  {name:'SHADOW FOREST',par:85,theme:'forest',boss:false,floor:228,width:2400,guardian:{title:'THORN WARDEN',hp:8,cool:1.4,patterns:[1,0],hue:250},map:makeTileMap(100,[[7,7,'W'],[6,13,'===='],[8,20,'A'],[6,18,'M'],[5,28,'====='],[7,32,'C'],[6,37,'M'],[8,43,'S'],[5,47,'===='],[9,11,'^^'],[9,25,'^^'],[9,40,'^^'],[4,22,'f'],[4,41,'f'],[8,41,'H'],[9,28,'R'],[7,51,'*'],[6,54,'N'],[8,3,'oooo'],[8,14,'ooo'],[8,34,'oooo'],[8,60,'M'],[7,60,'ooo'],[7,65,'A'],[9,67,'^^'],[4,68,'f'],[8,71,'M'],[5,72,'W'],[9,75,'R'],[6,77,'===='],[5,77,'oooo'],[5,81,'W'],[4,86,'f'],[7,88,'==='],[9,97,'G'],[10,0,floorTiles(100,[[0,15],[18,15],[33,14],[49,11],[63,8],[74,26]])]])},
  {name:'CURSED CASTLE',par:110,theme:'castle',boss:true,floor:228,width:2400,map:makeTileMap(100,[[8,5,'====='],[7,11,'A'],[6,15,'===='],[8,19,'C'],[5,25,'XQ'],[7,31,'S'],[6,35,'M'],[8,42,'W'],[5,46,'====='],[9,8,'^^'],[9,22,'^^'],[9,39,'^^'],[4,17,'B'],[4,34,'B'],[9,26,'R'],[7,49,'*'],[8,4,'ooo'],[8,18,'oooo'],[8,37,'ooo'],[7,58,'A'],[3,60,'D'],[6,63,'===='],[4,65,'B'],[5,63,'oooo'],[7,70,'S'],[9,69,'R'],[8,72,'F'],[5,86,'====='],[4,87,'ooo'],[9,97,'G'],[10,0,floorTiles(100,[[0,13],[13,3,'~'],[16,13],[29,3,'~'],[32,22],[54,3,'~'],[57,6],[63,4,'~'],[67,33]])]])},
  {name:'VEIL SPIRE',par:75,theme:'spire',vertical:true,boss:false,floor:792,width:720,map:makeTileMap(30,[[10,5,'>'],[5,18,'<'],[31,5,'===='],[30,5,'ooo'],[29,10,'===='],[27,14,'<'],[27,16,'===='],[27,20,'A'],[25,23,'M'],[23,25,'R'],[23,26,'===='],[22,26,'oo'],[19,24,'B'],[21,19,'M'],[22,9,'======'],[21,10,'ooo'],[21,2,'===='],[19,8,'M'],[17,5,'===='],[17,8,'A'],[15,8,'R'],[15,9,'===='],[14,17,'B'],[13,15,'M'],[13,17,'C'],[12,15,'H'],[11,20,'===='],[10,18,'B'],[9,14,'===='],[9,16,'W'],[8,14,'ooo'],[7,8,'M'],[6,8,'*'],[5,14,'===='],[5,16,'S'],[4,18,'B'],[3,21,'======'],[2,26,'G'],[33,0,floorTiles(30,[[0,30]])]],34)},
  // The tide floods the floor every ~13 seconds: ledges on row 7 or higher stay above the high-water line.
  {name:'FLOODED CRYPT',par:105,theme:'crypt',tide:true,boss:false,floor:228,width:2400,guardian:{title:'DROWNED WARDEN',hp:9,cool:1.5,patterns:[0,3,2],hue:300},map:makeTileMap(100,[[8,4,'==='],[7,8,'===='],[6,9,'ooo'],[8,2,'ooo'],[8,13,'N'],[7,14,'S'],[6,18,'M'],[6,20,'W'],[8,20,'oooo'],[7,22,'=='],[6,24,'XQ'],[7,27,'====='],[6,28,'ooo'],[9,30,'R'],[7,34,'A'],[9,35,'^^'],[7,38,'===='],[5,39,'oo'],[6,40,'H'],[8,44,'=='],[7,44,'C'],[6,46,'====='],[4,48,'*'],[8,51,'ooo'],[7,53,'==='],[9,12,'U'],[9,25,'U'],[9,41,'U'],[9,52,'U'],[7,58,'===='],[6,58,'oo'],[6,63,'M'],[9,64,'U'],[7,67,'==='],[8,70,'oooo'],[7,71,'A'],[9,72,'U'],[7,74,'===='],[9,77,'R'],[7,83,'==='],[5,87,'==='],[4,87,'oo'],[7,91,'==='],[9,97,'G'],[10,0,floorTiles(100,[[0,16],[18,14],[34,12],[48,12],[62,12],[76,24]])]])}
 ];
 // Hard mode remix: extra enemies, spikes and blades on top of each realm (story hard mode only)
 const HARD=[
  [[7,10,'S'],[9,31,'^^'],[7,27,'A'],[4,47,'B'],[7,55,'W'],[7,62,'S'],[4,79,'B']],
  [[7,4,'S'],[8,30,'C'],[9,44,'^^'],[7,55,'A'],[4,30,'f'],[7,79,'C'],[9,66,'^']],
  [[7,4,'S'],[8,18,'A'],[9,44,'^^'],[4,9,'B'],[7,60,'C'],[9,74,'^^']],
  [[6,12,'B'],[12,10,'W'],[4,12,'W'],[28,12,'W'],[25,27,'W']],
  [[9,36,'U'],[7,50,'S'],[5,30,'W'],[9,68,'U'],[5,65,'W']]
 ];
 const overlay=(map,extra)=>{const rows=map.map(r=>r.split(''));for(const [row,start,tiles] of extra)for(let i=0;i<tiles.length;i++)if(rows[row]&&start+i<rows[row].length)rows[row][start+i]=tiles[i];return rows.map(r=>r.join(''))};
 defs.forEach((d,i)=>{if(HARD[i])d.hardMap=overlay(d.map,HARD[i])});
 // Secret sixth realm, opened by finding all five hidden stars. The void swells like the crypt's tide, but faster.
 defs.secret={name:'VOID SANCTUM',par:70,theme:'void',tide:true,tideLow:5.5,boss:false,floor:228,width:1440,secret:true,map:makeTileMap(60,[[7,3,'===='],[6,4,'ooo'],[9,8,'^^'],[7,9,'==='],[4,15,'B'],[8,13,'ooo'],[6,17,'W'],[7,17,'===='],[6,22,'M'],[7,25,'A'],[7,26,'===='],[6,26,'ooo'],[3,28,'D'],[9,30,'R'],[7,31,'==='],[5,33,'W'],[6,34,'M'],[7,37,'===='],[8,39,'oo'],[9,41,'^^'],[6,42,'===='],[4,44,'*'],[9,44,'U'],[7,46,'=='],[6,48,'M'],[7,51,'===='],[6,51,'oooo'],[9,52,'U'],[6,55,'H'],[9,57,'G'],[10,0,floorTiles(60,[[0,10],[10,3,'~'],[13,9],[24,10],[36,3,'~'],[39,9],[50,10]])]])};
 return defs;
};

(function () {
 'use strict';

 // Each row gives the cast size, number of side hides, and optional room route.
 var chapters = [
  { name: '小屋和门廊', rooms: ['room'], peek: [.72,.60], decoys: 0, rounds: [
   [2,1],[2,1],[2,1],[2,1],[2,1],
   [2,1,['porch']],[3,1,['porch']],[3,2,['porch']],[3,1,['porch']],[3,2,['porch']]
  ] },
  { name: '庭院与储藏室', rooms: ['porch','garden'], peek: [.60,.46], decoys: 1, rounds: [
   [3,1],[3,2],[3,1,['room','garden']],[3,2],[3,2,['room','garden']],
   [4,2,['porch','pantry']],[4,1,['garden','pantry']],[4,2,['room','pantry']],[4,2,['garden','pantry']],[4,2,['porch','pantry']]
  ] },
  { name: '阁楼和玩具工坊', rooms: ['pantry','attic'], peek: [.46,.36], decoys: 2, rounds: [
   [4,2],[4,2,['room','attic']],[4,2],[4,1,['room','attic']],[4,2,['garden','attic']],
   [4,2,['pantry','workshop']],[4,3,['attic','workshop']],[5,2,['pantry','workshop']],[5,2,['garden','workshop']],[5,3,['attic','workshop']]
  ] },
  { name: '温室里的叶影', rooms: ['garden','greenhouse','workshop'], peek: [.36,.29], decoys: 3, rounds: [
   [4,2,['garden','greenhouse']],[4,2,['pantry','greenhouse']],[4,3],[5,2,['pantry','greenhouse','attic']],[5,3],
   [5,2,['attic','workshop','greenhouse']],[5,3],[5,3,['porch','greenhouse','pantry']],[6,3],[6,3,['garden','greenhouse','attic']]
  ] },
  { name: '集市捉迷藏', rooms: ['workshop','greenhouse','market'], peek: [.29,.22], decoys: 5, rounds: [
   [5,3],[5,3,['pantry','garden','market']],[5,4],[6,3,['attic','workshop','market']],[6,4],
   [6,3,['pantry','greenhouse','market']],[6,4],[6,3,['attic','garden','greenhouse','market']],[6,4,['pantry','workshop','greenhouse','market']],[6,4,['garden','greenhouse','workshop','market']]
  ] }
 ];

 var levels = [];
 chapters.forEach(function (chapter, chapterIndex) {
  chapter.first = levels.length;
  chapter.rounds.forEach(function (round, index) {
   levels.push({
    count: round[0],
    tails: round[1],
    rooms: round[2] || chapter.rooms,
    chapter: chapterIndex,
    decoys: chapter.decoys,
    peek: chapter.peek[0] + (chapter.peek[1] - chapter.peek[0]) * index / (chapter.rounds.length - 1)
   });
  });
 });
 // The opening round teaches one top edge and one side edge in the same view.
 levels[0].intro = [['rabbit', '椅背'], ['fox', '木箱', true]];
 levels[1].intro = [['bear', '圆盒'], ['raccoon', '藤篮', true]];
 window.HideLevels = { levels: levels, chapters: chapters };
}());

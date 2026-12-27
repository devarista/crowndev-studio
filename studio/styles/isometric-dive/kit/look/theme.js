/* Palette: the cream, rose, slate and navy of flat-industrial-2d, no new hues.
   Every solid has three tones: t = top, r = the lit right side, l = the shaded left side. Dark solids carry light ink. */
export const INK='#1A1D46',LIGHT_INK='#C9C1CE';
const s=(t,r,l,ink)=>({t,r,l,ink});
export const C={
 PAPER:s('#FBF9F6','#F4F0EB','#D9CFCB'),CREAM:s('#F4F0EB','#EADBD8','#CDBFC2'),
 ROSE:s('#E3C5C4','#D5B0B0','#B48C96'),BLUSH:s('#F3E4E2','#EBD6D5','#C9A9AD'),
 METAL:s('#E6DEDA','#D9CFCB','#B3A8B2'),LILAC:s('#BDBACB','#A9A6BC','#827F9C'),
 STEEL:s('#8583A3','#6E6C92','#55547C'),
 SLATE:s('#50507A','#46466C','#34345A',LIGHT_INK),NAVY:s('#2F3160','#262952','#1A1D46',LIGHT_INK),
 ROAD:s('#3B3B5E','#2A2B52','#2A2B52'),WALK:s('#A9A6BC','#827F9C','#6A6888')};
export const NEON='#F4F0EB',GLOW='#D5899B',LAMP='#F0C9BE',WHITE='#FBF9F6',BACK='#1A1D46';

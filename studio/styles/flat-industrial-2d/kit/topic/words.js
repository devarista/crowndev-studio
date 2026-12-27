/* TOPIC (placeholder): every word on screen and when it is up. Rewrite this file for each video. Frames are [in, out). */
export const TEXT={
 headline:{t:['Headline','text here'],b:12},   // there from the first frame, gone when the camera moves
 empty:{t:'empty place',a:102,b:150},
 landed:{t:'in its place',a:188,b:228},
 side:{t:'side note',a:52,b:300}};
/* Caption phrases [in, out, lines]. The words must be those of voice.json, in order; the page refuses to load if not. */
export const CAPTIONS=[
 [3,72,['Start with','the whole picture.']],[75,147,['Then move in close.']],[150,230,['One part','slides across.']],
 [234,297,['Now the lights','go out.']],[300,369,['Both sides','get equal space.']],[372,420,['End on','a still frame.']]];
/* Shortest time in frames for the rose block on one word. 0 = exactly the voice timing. */
export const MIN_WORD=4;

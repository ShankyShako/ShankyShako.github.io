/* Captions for the gym TV's tapes, transcribed from the audio and corrected
   by the person who made them. YouTube's automatic captions get most
   of these lines wrong. Lines too unclear to be sure of are left out, and so is
   the "... and friends" opener, which plays under the cover (GymTV.tsx).
   Each cue is [start, end, words], in seconds; two short lines fit. */
type Cue = readonly [number, number, string];

const CAPTIONS: Record<string, readonly Cue[]> = {
  Ei9tXoreNMQ: [
    [0, 3.2, "I'm sorry to interrupt, but you need to know news."],
    [3.3, 6.9, 'Today we found a flying cheeseburger.'],
    [8.3, 11.4, 'And it was spicy, from an airplane.'],
    [11.5, 13.3, "And now it's on the floor."],
    [13.4, 15.8, 'And now for these commercials.'],
    [18, 19.6, 'Do you want chicken?'],
    [19.7, 22.6, 'You can get chicken at Chicken It.'],
    [23.3, 26.2, 'Oh no, the news is like, failing.'],
  ],
  Ln_TDGKcK6o: [
    [2.1, 3.6, 'Minisode 1'],
    [3.7, 5.6, 'Hide and… psych?'],
    [7, 9.8, 'Dad, can I be hider again?'],
    [10.5, 11.9, 'Sure, son.'],
    [12, 13.2, 'Yay!'],
    [14.7, 16.2, 'Push here.'],
    [16.4, 17.5, 'Sure.'],
    [17.6, 18.8, 'Yay!'],
    [19.6, 20.8, 'Okay.'],
    [22, 23.2, 'Son!'],
    [23.9, 26, "She can't find me here."],
    [26.2, 28.1, "Oh well, I can't find him."],
    [28.2, 29.5, 'Too bad.'],
    [30, 33, 'Dun dun dun dun dun dun'],
  ],
  uyNAC5RpPKM: [
    [1.6, 2.8, 'Previously…'],
    [2.9, 5.2, "Oh well, I can't find him."],
    [6.9, 8.3, 'Nooooo!'],
    [8.4, 10.4, "Let's never speak of this again."],
    [10.5, 11.8, 'Psych!'],
  ],
  vXC0QB45ntw: [
    [1.6, 2.5, 'Minisode 3'],
    [2.6, 4.4, 'Hero vs. Villain'],
    [4.7, 5.4, 'Smashing.'],
    [5.5, 7.1, 'Ha ha ha!'],
    [7.4, 8.4, 'Mr. Long Earz!'],
    [8.5, 9.6, 'Ha ha ha!'],
    [10.4, 11.1, 'Captain Curlz!'],
    [11.1, 12.9, '(cricket sounds)'],
    [13, 14.4, 'Oh, come on.'],
  ],
  iKox0rqKU7w: [
    [3.6, 5.2, 'Oh boy, oh boy, 30 followers!'],
    [5.2, 6, 'Shut up.'],
  ],
  lLiFBqxT8bE: [
    [1.9, 4.6, 'After seven years of training…'],
    [7.6, 9.9, 'He was ready for his destiny.'],
    [10.2, 11.5, "I'm ready."],
    [11.7, 13.4, 'It begins.'],
    [15.7, 16.8, "What's 9+10?"],
    [16.8, 18.2, '21?'],
  ],
  '9CYdax6VG6w': [
    [2.1, 2.7, 'Bam!'],
    [2.8, 3.8, 'Bam!'],
    [4.9, 6.8, 'Romantic magic wheels!'],
    [7, 7.7, 'Whoa!'],
    [7.8, 9, 'Third wheels rule!'],
    [9.1, 10.4, "Happy New Year's!"],
    [10.5, 12, 'Oh, wait.'],
  ],
  Jd02GBTYWzI: [
    [2.7, 3.5, '(click)'],
    [8.8, 10.2, 'Aw, man…'],
    [12, 14.2, "There's a time and a place for everything."],
    [14.3, 16, 'Just wait!'],
    [16.3, 19.1, 'Yesterday, you said tomorrow,'],
    [19.2, 21.1, 'and everything else happened after that.'],
    [21.2, 22.6, 'Because of you.'],
    [22.8, 24.3, 'Just wait!'],
    [24.5, 26.4, 'So inspirational.'],
  ],
  w8rX0aPw3js: [
    [1.5, 2.8, 'Steve vs. Chicken, part 1'],
    [2.9, 4.2, "Hi, I'm Steve! Yeeah!"],
    [4.3, 5.8, 'Wtw! (What the what!)'],
    [7.7, 8.3, 'A chicken!'],
    [8.4, 9.2, 'I kill chicken!'],
    [9.3, 10.1, 'Die!'],
    [10.2, 11.1, 'Yay!'],
    [11.2, 12.3, 'The end.'],
  ],
};

/** The words spoken `t` seconds into tape `id`, or ''. */
export const captionAt = (id: string, t: number) => CAPTIONS[id]?.find(([from, to]) => t >= from && t < to)?.[2] ?? '';

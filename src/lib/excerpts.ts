export interface Excerpt {
  id: string;
  title: string;
  source: string;
  text: string;
}

export const EXCERPTS: Excerpt[] = [
  {
    id: "moby",
    title: "Moby-Dick",
    source: "Herman Melville",
    text: "Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world.",
  },
  {
    id: "dream",
    title: "I Have a Dream",
    source: "Martin Luther King Jr.",
    text: "I have a dream that one day this nation will rise up and live out the true meaning of its creed. We hold these truths to be self-evident, that all men are created equal.",
  },
  {
    id: "pride",
    title: "Pride and Prejudice",
    source: "Jane Austen",
    text: "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood.",
  },
  {
    id: "road",
    title: "The Road Not Taken",
    source: "Robert Frost",
    text: "Two roads diverged in a yellow wood, and sorry I could not travel both and be one traveler, long I stood and looked down one as far as I could to where it bent in the undergrowth.",
  },
];

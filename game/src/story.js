// Define seven original contacts, story beats, locations and rewards.
export const STORY = [
  {
    title: 'Borrowed Name',
    giver: 'Mara Venn',
    line: 'Someone sold your name to the port. Take this envelope before they sell the rest.',
    objective: 'Deliver Mara’s envelope to the Sunroom garage.',
    district: 'SUNSET QUAY',
    giverAt: [-33, -301],
    target: [94, -294],
    mechanic: 'delivery',
    reward: 450,
    respect: 1
  },
  {
    title: 'Salt in the Cut',
    giver: 'Ivo Sanz',
    line: 'The ledger has a second copy. Catch the courier before it reaches Goldline.',
    objective: 'Close on the courier at Lumen Avenue.',
    district: 'GOLDLINE',
    giverAt: [-8, -294],
    target: [106, -94],
    courierFrom: [56, -94],
    mechanic: 'chase',
    reward: 650,
    respect: 2
  },
  {
    title: 'No Witness',
    giver: 'Nessa Vale',
    line: 'The clerk keeps names, not secrets. Walk in quiet and find the blue door.',
    objective: 'Reach the blue door on foot in Mirador.',
    district: 'MIRADOR',
    giverAt: [56, -94],
    target: [-144, 56],
    mechanic: 'stealth',
    reward: 700,
    respect: 2
  },
  {
    title: 'Porcelain Harbor',
    giver: 'Tomas Rill',
    line: 'They are guarding the plates at the docks. Take them, then leave no one behind.',
    objective: 'Clear the dock guards in Tideline Port.',
    district: 'TIDELINE PORT',
    giverAt: [-144, 56],
    target: [156, 156],
    mechanic: 'shootout',
    gang: [[144, 156], [168, 156], [156, 138]],
    reward: 950,
    respect: 3
  },
  {
    title: 'No Loose Ends',
    giver: 'Mara Venn',
    line: 'The plates are yours. The people who want them are already on the road.',
    objective: 'Lose the response and reach the old breakwater.',
    district: 'SUNSET QUAY',
    giverAt: [156, 156],
    target: [-194, -94],
    mechanic: 'getaway',
    reward: 1050,
    respect: 3
  },
  {
    title: 'High Water',
    giver: 'Ivo Sanz',
    line: 'The harbor gate closes at sundown. Prove you can beat the tide.',
    objective: 'Reach the harbor gate before the clock runs out.',
    district: 'TIDELINE PORT',
    giverAt: [-194, -94],
    target: [206, 206],
    mechanic: 'time-trial',
    seconds: 100,
    reward: 1250,
    respect: 4
  },
  {
    title: 'The Quiet Ledger',
    giver: 'Nessa Vale',
    line: 'Your name was borrowed. The debt was not. Tonight, we close the book.',
    objective: 'Take the ledger, clear the room, and drive out through the south gate.',
    district: 'GOLDLINE',
    giverAt: [206, 206],
    target: [6, 6],
    escapeTarget: [-44, -294],
    mechanic: 'final-job',
    gang: [[6, 18], [22, 18], [14, 31]],
    reward: 2400,
    respect: 6
  }
];

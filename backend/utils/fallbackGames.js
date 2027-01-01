// Shown when RAWG has no key or does not answer. No covers or ratings, so nothing here is made up.
const list = [
  ["Valorant", "Shooter"],
  ["Counter-Strike 2", "Shooter"],
  ["Apex Legends", "Shooter"],
  ["Fortnite", "Action"],
  ["PUBG: Battlegrounds", "Shooter"],
  ["Call of Duty: Warzone", "Shooter"],
  ["Overwatch 2", "Shooter"],
  ["Tom Clancy's Rainbow Six Siege", "Shooter"],
  ["Destiny 2", "Shooter"],
  ["Helldivers 2", "Shooter"],
  ["Left 4 Dead 2", "Shooter"],
  ["Deep Rock Galactic", "Shooter"],
  ["League of Legends", "Strategy"],
  ["Dota 2", "Strategy"],
  ["Rocket League", "Sports"],
  ["EA Sports FC 25", "Sports"],
  ["Minecraft", "Adventure"],
  ["Terraria", "Adventure"],
  ["Valheim", "Adventure"],
  ["Monster Hunter: World", "RPG"],
  ["Genshin Impact", "RPG"],
  ["Among Us", "Casual"],
  ["Fall Guys", "Casual"],
  ["It Takes Two", "Adventure"],
];

const toId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const fallbackGames = list.map(([name, genre]) => ({
  id: toId(name),
  name,
  background_image: null,
  rating: null,
  released: null,
  genres: [{ id: toId(genre), name: genre }],
}));

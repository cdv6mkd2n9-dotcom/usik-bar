import { all, json } from "./_lib.js";

// Список записей для календаря (без секретных токенов отмены)
export async function onRequestGet({ env }) {
  const list = await all(env);
  return json(list.map(({ token, ...b }) => b));
}

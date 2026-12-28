import { NextRequest, NextResponse } from "next/server";
import { catalogMenu, formatPrice, type MenuItem } from "../../../lib/catalog";

const stopWords = new Set([
  "что", "есть", "мне", "можно", "хочу", "найди", "покажи", "подбери", "подобрать",
  "пожалуйста", "какие", "какой", "какая", "какое", "мне", "для", "или", "это", "блюдо", "блюда", "позиция", "позиции", "неострое", "неострые", "острые", "острое", "острый", "острая",
  "из", "на", "в", "до", "со", "без", "ли", "бы", "сам", "самое", "самый", "комбо", "набор", "сет"
]);

function extractBudget(message: string): number | null {
  const match = message.match(/(?:до|меньше|не дороже|бюджет)\s*([0-9][0-9\s]*)/i);
  if (!match) return null;
  const value = Number(match[1].replace(/\s/g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export async function POST(request: NextRequest) {
  let body: { message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ answer: "Не удалось прочитать запрос. Попробуйте ещё раз.", items: [] }, { status: 400 });
  }

  const message = String(body.message || "").trim();
  if (!message) {
    return NextResponse.json({ answer: "Напишите, что вы ищете в меню.", items: [] });
  }

  const lower = message.toLocaleLowerCase("ru");
  const asksAboutAllergy = /аллерг|аллерген|неперенос|безопасн|состав|ингредиент/.test(lower);
  const asksDietaryGuarantee = /вегетариан|веган|халяль|халал|без глют|глютен|постн/.test(lower);
  if (asksAboutAllergy) {
    return NextResponse.json({
      answer: "В каталоге нет гарантированно полного состава блюд. Описание может не включать соусы и специи, а отсутствие ингредиента в описании не означает его отсутствие в блюде. По аллергии, непереносимости или точному составу нужно обязательно уточнить информацию у оператора — я не буду угадывать.",
      items: []
    });
  }

  if (asksDietaryGuarantee) {
    return NextResponse.json({
      answer: "В исходной базе нет проверенных отметок для вегетарианского, веганского, халяльного или безглютенового питания. По названию или краткому описанию нельзя надёжно подтвердить соответствие — уточните это у оператора.",
      items: []
    });
  }

  const budget = extractBudget(lower);
  const asksNotSpicy = /не\s*остр|неостр|без\s*остр/.test(lower);
  const asksSpicy = !asksNotSpicy && /остр|чили|халапень|кимчи|том\s*ям/.test(lower);
  const asksCombo = /комбо|набор|сет/.test(lower);

  const tokens = lower
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2 && !stopWords.has(token) && !/^\d+$/.test(token));

  let candidates = catalogMenu.filter((item) => {
    if (budget !== null && item.price_kzt > budget) return false;
    if (asksNotSpicy && item.spiciness !== "неострое") return false;
    if (asksSpicy && item.spiciness !== "острое") return false;
    if (asksCombo && item.category !== "Комбо") return false;
    return true;
  });

  const scored: { item: MenuItem; score: number }[] = candidates.map((item) => {
    const haystack = [
      item.name, item.restaurant, item.category, item.description, item.composition
    ].join(" ").toLocaleLowerCase("ru");
    const score = tokens.reduce((total, token) => total + (haystack.includes(token) ? 1 : 0), 0);
    return { item, score };
  });

  if (tokens.length) {
    candidates = scored.filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.item.price_kzt - b.item.price_kzt)
      .map((entry) => entry.item);
  } else if (budget !== null || asksNotSpicy || asksSpicy || asksCombo) {
    candidates = candidates.slice().sort((a, b) => a.price_kzt - b.price_kzt);
  } else {
    candidates = [];
  }

  const results = candidates.slice(0, 4);
  let answer = "";
  if (!results.length) {
    answer = "Не нашёл точного совпадения в текущем каталоге. Попробуйте назвать блюдо, ресторан, категорию или указать бюджет — например, «комбо до 8000».";
  } else {
    const reason = budget !== null
      ? "в пределах " + formatPrice(budget)
      : asksNotSpicy
        ? "с пометкой «неострое» в каталоге"
        : asksSpicy
          ? "с пометкой «острое» в каталоге"
          : asksCombo
            ? "комбо из каталога"
            : "подходящие совпадения из каталога";
    answer = "Нашёл " + results.length + " вариант(а): " + reason + ". Цены и описания приведены по базе меню; наличие и итоговую стоимость подтверждает оператор.";
  }

  return NextResponse.json({ answer, items: results });
}

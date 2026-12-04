const SECTION_ICONS: [RegExp, string][] = [
  [/game|खेल|क्रीडा/i, "🎮"],
  [/परिवार|family/i, "👨‍👩‍👧"],
  [/funny|हास्य|मज़ेदार/i, "😄"],
  [/math|science|गणित|विज्ञान/i, "🔢"],
  [/animal|पशु|पक्षी|वन्य/i, "🐘"],
  [/katha|कथा/i, "📖"],
  [/god|देव|भगवान|भक्ति/i, "🙏"],
  [/nature|प्रकृति|वृक्ष/i, "🌳"],
  [/food|अन्न|भोजन|फल/i, "🍎"],
];

export function sectionIcon(section: string): string {
  for (const [pattern, icon] of SECTION_ICONS) {
    if (pattern.test(section)) return icon;
  }
  return "📚";
}

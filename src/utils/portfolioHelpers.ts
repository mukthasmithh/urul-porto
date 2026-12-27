export interface FilterableItem {
  id: string;
  category: string;
}

export function filterByCategory<T extends FilterableItem>(
  items: T[],
  activeCategory: string
): T[] {
  if (!activeCategory || activeCategory === 'ALL') {
    return items;
  }
  return items.filter(
    (item) => item.category.toUpperCase() === activeCategory.toUpperCase()
  );
}

export function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export function clampSlider(value: number, min = 0, max = 100): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function validateContactForm(fields: {
  name: string;
  email: string;
  message: string;
}): { valid: boolean; errors: Partial<Record<'name' | 'email' | 'message', string>> } {
  const errors: Partial<Record<'name' | 'email' | 'message', string>> = {};
  if (fields.name.trim().length < 2) {
    errors.name = 'Nama minimal 2 karakter.';
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(fields.email.trim())) {
    errors.email = 'Masukkan alamat email yang valid.';
  }
  if (fields.message.trim().length < 10) {
    errors.message = 'Ceritakan kebutuhan proyek minimal 10 karakter.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export type CategoryNode = { id: number; parent?: { id: number } | null };

export function orderCategoryTree<T extends CategoryNode>(categories: T[]): { category: T; depth: number }[] {
    const unique = [...new Map(categories.map(category => [category.id, category])).values()];
    const ids = new Set(unique.map(category => category.id));
    const children = new Map<number, T[]>();
    const roots: T[] = [];
    for (const category of unique) {
        const parent = category.parent?.id;
        if (parent == null || parent === category.id || !ids.has(parent)) roots.push(category);
        else children.set(parent, [...(children.get(parent) ?? []), category]);
    }
    const visited = new Set<number>();
    const result: { category: T; depth: number }[] = [];
    const visit = (category: T, depth: number) => {
        if (visited.has(category.id)) return;
        visited.add(category.id);
        result.push({ category, depth });
        for (const child of children.get(category.id) ?? []) visit(child, depth + 1);
    };
    roots.forEach(category => visit(category, 0));
    unique.forEach(category => visit(category, 0));
    return result;
}

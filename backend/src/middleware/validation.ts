export function pagination(page:unknown,limit:unknown) {
    return [page,limit].every(v=>typeof v === 'string' && /^[1-9]\d{0,15}$/.test(v) && Number.isSafeInteger(Number(v)))
        && Number(limit)<=100 && Number.isSafeInteger((Number(page)-1)*Number(limit));
}
export function pattern(value:string) {
    return '%' + value.replace(/[\\%_]/g,'\\$&') + '%';
}

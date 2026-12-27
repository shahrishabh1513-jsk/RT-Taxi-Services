export function pathTo(page: string) {
  return (__REVIEW__ ? "#/" : "/") + (page === "home" ? "" : page);
}
export function asset(file: string) {
  return (__REVIEW__ ? "./assets/" : "/assets/") + file;
}

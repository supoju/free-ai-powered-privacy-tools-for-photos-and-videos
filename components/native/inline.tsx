export function inline(t: string = "") {
  return t.split(/(\[[^\]]+\]\(\/[^)]*\))/g).map((v, i) => {
    const m = v.match(/^\[(.+?)\]\((.+?)\)$/);
    return m ? (
      <a key={i} href={m[2]}>
        {m[1]}
      </a>
    ) : (
      v
    );
  });
}

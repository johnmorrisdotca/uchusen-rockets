// What this package holds the same way as every package of the family: the shared template and the README writer, the one list of the family, and the README
// block written from it. Changing a shared file means changing it in every repository at once, with the new hash recorded here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { WORDS } from "../demo/words.ts";
import { renderIndex } from "../scripts/page.ts";

interface Template {
  FAMILY: { id: string; name: string; kana: string }[];
  FAMILY_GROUPS: { members: string[] }[];
  FAMILY_PITCH: Record<string, string>;
  FAMILY_NOT_ON_NPM: string[];
  FAMILY_TEMPLATE_VERSION: string;
  familyRepo(id: string): string;
}
interface Writer {
  familyBlockOf(readme: string): string | null;
  familyReadmeBlock(id: string): string;
}
const template = (await import("@johnmorrisdotca/kazoku-ui/family-template")) as Template;
const writer = (await import("@johnmorrisdotca/kazoku-ui/family-readme")) as Writer;

const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(read("package.json")) as { name: string };
const id = pkg.name.replace(/^@[^/]+\//, "");


test("it lists every package of the family, in order, each with its Japanese name and a line on it", () => {
  assert.deepEqual(template.FAMILY_GROUPS.flatMap((group) => group.members), template.FAMILY.map((one) => one.id));
  for (const group of template.FAMILY_GROUPS) assert.deepEqual(group.members, [...group.members].sort());
  for (const one of template.FAMILY) {
    const slug = one.name.toLowerCase().replaceAll(" ", "-");
    // Microma JP keeps the repository name it was made under
    assert.ok(one.id === slug || one.id.startsWith(`${slug}-`) || one.id === "michroma-jp", one.id);
    assert.match(one.kana, /\S/, one.id);
    assert.match(template.FAMILY_PITCH[one.id] ?? "", /^(?:Japanese |[^A-Z.]).*[^.]$/, one.id);
  }
  assert.deepEqual(Object.keys(template.FAMILY_PITCH).sort(), template.FAMILY.map((one) => one.id).sort());
  assert.ok(template.FAMILY.some((one) => one.id === id));
});

test("the Menu and footer link to npm and the Use it tab shows the install line", () => {
  assert.ok(!template.FAMILY_NOT_ON_NPM.includes(id));
  const page = renderIndex();
  const npm = `href="https://www.npmjs.com/package/${pkg.name}"`;
  assert.ok(page.split("<kazoku-menu")[1]?.split("</kazoku-menu>")[0]?.includes(npm));
  assert.ok(page.split('<footer class="fam-foot">')[1]?.includes(npm));
  assert.ok(page.split('id="use"')[1]?.split("</section>")[0]?.includes(`<code>npm install ${pkg.name}</code>`));
});

test("the demo page is made with the family's header and footer, with the kazoku-ui language picker and theme switch in the header", () => {
  const page = read("scripts/page.ts");
  for (const call of ["familyHead(", "familyHeader(", "familyFooter(", "familyUnreviewed(", "FAMILY_SCRIPT"]) assert.ok(page.includes(call), call);
  const html = read("demo/index.html");
  for (const marker of ["family:head", "family:header", "family:unreviewed", "family:footer", "family:scripts"]) assert.ok(html.includes(`<!--${marker}`), marker);
  const pageHtml = renderIndex();
  const header = pageHtml.split("</header>")[0]!;
  const member = template.FAMILY.find((one) => one.id === id)!;
  assert.ok(header.includes(`<h1>${member.name} <span lang="ja">${member.kana}</span></h1>`));
  assert.ok(header.includes('class="slogan"'));
  assert.ok(header.includes('data-say="pitch"'));
  assert.ok(header.includes("<kazoku-language-picker"));
  assert.ok(header.split("<kazoku-menu")[1]?.split("</kazoku-menu>")[0]?.includes("<kazoku-theme-switch"));
  const footer = pageHtml.split('<footer class="fam-foot">')[1]!;
  assert.ok(footer.includes(WORDS.en.creditLine!));
  assert.ok(footer.includes(WORDS.ja.creditLine!));
  assert.ok(footer.includes("/NOTICE.md"));
  assert.equal(pageHtml.match(/id="rockets"/g)?.length, 1);
});

test("the README's family is the block family:readme writes from the template, under a heading of its own, naming every package once", () => {
  const readme = read("README.md");
  const block = writer.familyBlockOf(readme);
  assert.notEqual(block, null, "README.md has no family markers");
  assert.equal(block, writer.familyReadmeBlock(id));
  assert.equal(readme.split("<!-- family:start").length - 1, 1);
  assert.match(readme, /\n#{2,3} The family( \/ ファミリー)?\n+<!-- family:start/);
  for (const one of template.FAMILY) assert.equal((block ?? "").split(`](${template.familyRepo(one.id)})`).length - 1, 1, one.id);
});

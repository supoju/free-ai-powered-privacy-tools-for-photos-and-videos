import type { NativeRouteProps } from './registry';
import { HeroTool, Section } from '../Layout';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { uiStringsFor } from '@/lib/ui-strings';
import Editor from './Editor';

const details = [
  ['nose','Nose tip','240, 345','In A, follow the bright background down the bridge. The tip still makes a distinct point. In B the light and dark areas blend across that point, though you can still tell which way the person faces.'],
  ['chin','Chin','272, 450','Look for the turn where the front of the chin becomes the underside of the jaw. A leaves the lower curve intact. B softens the turn. The neck below it still gives you a sense of the head position.'],
  ['hair','Hairline','272, 190','Start at the top of the crop and work down toward the temple. A keeps the original transition into the forehead. B takes in part of that transition, the cost of moving the upper edge higher.']
];

export default function PortraitGuide({config,route}: NativeRouteProps) {
  return <>
    <SiteHeader config={config} route={route}/>
    <main id="main" className="bf-tool-page bf-mode-faces">
      <HeroTool title="Which face blur effect suits your photo?">
        <p>Choose a photo and drag an oval over the face.</p>
        <Editor u={uiStringsFor(config.language)} mode="faces" portrait />
      </HeroTool>
      <Section title="See both edits on the same portrait">
        <div className="ss-grid">
          {[
            ['side-30892505.jpg','Original','Left-facing portrait against a pale background'],
            ['close-profile.png','A · Close fit','Inner face blurred with the nose tip and chin still sharp'],
            ['wide-profile.png','B · Extended fit','Softened profile extending into the light background']
          ].map(([file,label,alt])=><figure key={file}>
            <img src={`/images/${file}`} alt={alt} width={300} height={450} loading="lazy" />
            <figcaption><a download href={`/images/${file}`}>Download {label} {file.endsWith('jpg')?'JPG':'PNG'}</a></figcaption>
          </figure>)}
        </div>
        <small>Source: <a href="https://www.pexels.com/photo/silhouette-of-a-man-in-profile-against-white-background-30892505/">Silhouette of a Man in Profile Against White Background</a> · <a href="https://www.pexels.com/license/">Pexels license</a></small>
        <p>Pick A if the hairstyle is the subject and you only want to take attention away from the eyes. Pick B if the shape of the nose and chin matters more than keeping a crisp border against the background. For a portrait like this one, the most revealing line runs along the outside of the face.</p>
        <div className="ss-scroll"><table><caption>Export notes · pixels from the top left of the original</caption><thead><tr><th>Version</th><th>Left, top</th><th>Box width × height</th><th>Saved PNG</th></tr></thead><tbody>
          <tr><th>A</th><td>302, 302</td><td>122 × 184</td><td>900 × 1350</td></tr>
          <tr><th>B</th><td>230, 190</td><td>310 × 406</td><td>900 × 1350</td></tr>
        </tbody></table></div>
        <p>Both edits use Blur, an oval and a strength setting of 75. The box measures the area the oval fits inside. It tells you where the edit reaches, not how strong it is. The editor scales its smoothing to the size of the selected area, so the texture inside a larger oval can also look softer at the same setting.</p>
      </Section>
      <Section title="Try the portrait in the editor">
        <ol>
          <li><strong>Start with the example.</strong> Choose <a href="#editor">Try the side portrait</a>. The starting oval is a manual example, not a prediction about which features need hiding. Tap it to switch it off and see the original underneath.</li>
          <li><strong>Draw your own area.</strong> Start on clear space above and to the left of the feature. Drag diagonally toward the opposite corner. The two ends of your drag set the corners of a rectangle. The curved edge inside that rectangle shows how much of the face will change.</li>
          <li><strong>Save one option at a time.</strong> Choose Open PNG for review. Look at the picture without the editing outline, then download the PNG. Give the first file a name such as portrait-close.png before making the second edit.</li>
          <li><strong>Return to the same source.</strong> Switch off the first oval before drawing the next one. If you have already closed the editor, reopen the original JPG. Starting from the first PNG would blur some of the same pixels twice and make the comparison harder to interpret.</li>
        </ol>
        <p>For your own picture, open the <a href="/#editor">free single-photo editor</a>. The photo stays in your browser while you edit it. Check the suggested areas before adding your own. A side view can go undetected, especially when only one eye is visible. You can still draw over it manually.</p>
      </Section>
      <Section title="Keep the hairline and background in view">
        <p>Imagine you’re showing a haircut. Someone looking at the photo needs to see the temple, the line around the ear and the way the fringe falls. Before drawing, pick the nearest strand of hair that needs to stay sharp. Use it as a stopping point for the upper edge.</p>
        <h3>Work from the eye toward the mouth</h3>
        <p>In a three-quarter view the far eye may appear as a thin dark mark beside the bridge of the nose. Check that mark separately from the nearer eye. A box centered on the nearer pupil can miss the far lashes even if the rest of the eye area looks soft.</p>
        <p>Next look below the nose. If you want to keep the expression, stop above the lips and check whether the corners of the mouth are still distinct. If the smile itself is a feature you want to obscure, include both corners. An oval narrows at its bottom, so a low lip can slip outside the curve.</p>
        <h3>Use the background as a reference</h3>
        <p>Find a straight edge near the face, such as a window frame or a stripe in a wall. Follow it through the picture. A sudden fuzzy break tells you exactly where the edit crossed into the scene. With a plain backdrop like the one here, look for a gray band along the bright side instead.</p>
        <p>A close fit works best when the person is comfortable being recognized. In a haircut portfolio, for example, someone who knows the client may recognize the sideburns or earrings even if no eye detail remains.</p>
      </Section>
      <Section title="Extend the cover past the facial outline">
        <p>For a stronger change to the silhouette, begin with the point that sticks out farthest. On this left-facing portrait that means starting in the light space to the left of the nose. On a right-facing portrait allow the extra space on the right. The center of the head is a poor guide when the face turns away.</p>
        <h3>Check the widest part of the oval</h3>
        <p>Picture a horizontal line through the middle of the selection. That’s where the oval reaches farthest sideways. If the nose sits well above that line, the curve may pass through the bridge even though the left edge of the box looks generous. Shift the middle toward the nose before widening the entire selection.</p>
        <h3>Follow the underside of the jaw</h3>
        <p>Move your attention from the lower lip down to the chin, then back toward the ear. A tilted head often puts the chin near a bottom corner. Leave enough room below it for the curve to pass under the jaw. Watch the collar at the same time if you need to preserve a clothing detail.</p>
        <p>When two people lean together, check the gap between their cheeks. If the wider oval crosses onto the second person, try a taller, narrower area first. A separate small cover can catch an exposed tip without extending the whole edit across the other face.</p>
      </Section>
      <Section title="Compare the downloaded crops at 100%">
        <p>Each pair below shows the same 128 × 112 pixels cut from the finished PNGs. The coordinates give the left and top of the crop. A is on the left and B on the right. Switch your image viewer to actual size rather than fit to window to repeat the check on the full files.</p>
        {details.map(([key,title,origin,note])=><figure key={key}>
          <h3>{title} · {origin}</h3>
          <div className="ss-cluster"><img src={`/images/close-${key}.png`} width={128} height={112} alt={`A · close fit at the ${title.toLowerCase()}`} loading="lazy" />{' '}<img src={`/images/wide-${key}.png`} width={128} height={112} alt={`B · extended fit at the ${title.toLowerCase()}`} loading="lazy" /></div>
          <figcaption>{note}</figcaption>
        </figure>)}
        <p>To compare on a small screen, open the files in sequence and keep one fixed point, such as the top of the ear, in the same spot. Flip between the images without pinching to zoom. A stationary reference helps you separate a real change at the edge from a change in magnification.</p>
      </Section>
      <Section title="What if the edge looks wrong?">
        <h3>Why is there a sharp crescent beside the nose?</h3>
        <p>Look at the uncovered sliver against the original. If it matches exactly, the selection stopped short. Changing strength only affects pixels inside the cover. Redraw toward the sliver and check the new boundary with the editing handles out of view.</p>
        <h3>Why does the background look smudged?</h3>
        <p>A wide selection mixes the subject’s dark tones with the bright space around them. Bring the edge closer on the background side. If the outline becomes readable again before the smudge disappears, decide which matters more for this picture. A different angle with less contrast behind the subject may work better.</p>
        <h3>What if glasses still give the face away?</h3>
        <p>Follow the frame from the bridge to the hinge. A distinctive arm or bright reflection can extend well beyond the eye. Include it if necessary, then inspect the lens for a second view of the room or another person.</p>
        <h3>Why does the shared picture look different?</h3>
        <p>Open the attachment itself and compare it with your named file. A photo picker may group the original and both copies under nearly identical thumbnails. Check the file name and dimensions before sending a replacement.</p>
      </Section>
      <Section title="When a blurred portrait still gives someone away">
        <p>Step back from the detail crops and look at the whole frame at the size your audience will see. Can you place the person from the uniform, the setting or a name on the wall? Think about who will receive it. A teammate may need only a jersey number, while a stranger may miss it entirely.</p>
        <p>If the face must be concealed, use a solid cover over the full identifying area and inspect the result again. Crop out unrelated clues, including reflections, and review the accompanying caption. Neither blur example establishes anonymity. If recognition could put someone at risk and you cannot remove the clues, leave the photo out.</p>
        <a href="#editor">Return to the portrait editor</a>
      </Section>
    </main>
    <SiteFooter config={config}/>
  </>;
}

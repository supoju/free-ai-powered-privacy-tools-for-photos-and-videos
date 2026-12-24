# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-22 · 不要沿用灰模的五美元打包和模拟付款。 — why: 现行方案按月年订阅验证批量权限，单张始终免费免登录，交易只在沙箱验证。 (from run_b0fe109d-6c0-design)
- 2026-12-19 · 首页账号入口放在菜单外；不能把配置就绪或跳到 Google 当作登录成功。 — why: 正式站配置两项均真但页头无入口，必须在电脑和手机确认回站会话、刷新保持与退出。 (from run_41255b61-def-design)

## Product decisions
- 2026-12-15 · 成品复核必须重新解码即将下载的同一份原尺寸文件，修改遮罩后撤销旧下载。 — why: 只隐藏编辑框不能验证交片文件；图库合照与草稿范围不代表检测结果。 (from run_cf7d25d3-912-design)

## Open issues
- 2026-12-19 · QA keeps finding: commerce:site-payment-unwired:pro:/pricing/ — the pricing page sells the "pro" plan but has no checkout link for it: give that plan's call to action <a href="/api/pay/checkout?plan=pro" data-shipsite-ch — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 7×] (from run_55f2e7f8-bd9-infra-qa)

## Lessons
- 2026-12-24 · 上传区拖入状态要按实际事件实测填色变化，长任务进度轨要覆写浏览器原生外观。 — why: 首页绘制的状态实测发现拖入反馈不足和原生进度条，不能单凭样式选择器判定通过。 (from run_67293dc3-8ce-design)
- 2026-12-24 · 毕业照示例按实际检测框绘制，不能照搬设计稿示意坐标。 — why: 首页绘图的示意遮罩偏到肩部，不能作为真实遮脸效果。 (from run_6294d3f6-0cb-design)
- 2026-12-22 · 手机上传区先放可用的选图键，图形后置，导入后另挂处理键。 — why: 390宽草图中图形前置令选图起点落到466像素，复用同键还会混淆可选图与不可处理。 (from run_1e4cb6eb-7ed-design)
- 2026-12-15 · Keep the WebKit main-thread tile drawing path and recheck WASM memory limits when updating ONNX Runtime. — why: WebKit failed real group-photo detection before these changes; desktop and phone tests now detect three faces without WebGPU. (from run_f526ae89-a96)

// Vẽ motion graphic gốc của các bộ phong cách TISA thành chuỗi PNG trong suốt.
//   node ve.mjs viec.json
// viec.json: [{"goi":"03-gold-system","props":{...},"w":1920,"h":1080,"fps":30,"giay":3.2,"ra":"/duong/thu-muc"}]
// Mỗi bộ có goi/<ten>/tisa.tsx đăng ký composition "TISA" (props bất kỳ của bộ + w/h/fps/giay).
// Gói (bundle) lưu ở .goi-san/<ten>-<mã nguồn>, chỉ gói lại khi nguồn đổi.
import {bundle} from '@remotion/bundler';
import {selectComposition, renderFrames} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const GOC = path.dirname(fileURLToPath(import.meta.url));
const viec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

const maNguon = (dir) => {
  const h = crypto.createHash('md5');
  const di = (d) => {
    for (const f of fs.readdirSync(d).sort()) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) di(p);
      else h.update(f + fs.readFileSync(p));
    }
  };
  di(path.join(dir, 'src'));
  h.update(fs.readFileSync(path.join(dir, 'tisa.tsx')));
  return h.digest('hex').slice(0, 10);
};

const daGoi = {};
async function layGoi(ten) {
  if (daGoi[ten]) return daGoi[ten];
  const dir = path.join(GOC, 'goi', ten);
  const ra = path.join(GOC, '.goi-san', `${ten}-${maNguon(dir)}`);
  if (!fs.existsSync(path.join(ra, 'index.html'))) {
    process.stderr.write(`  gói ${ten}…\n`);
    await bundle({
      entryPoint: path.join(dir, 'tisa.tsx'),
      publicDir: path.join(dir, 'public'),
      outDir: ra,
      enableCaching: true,
    });
  }
  return (daGoi[ten] = ra);
}

const nhanh = Number(process.env.TISA_LUONG || 0) || undefined;
let loi = 0;
async function ve1(v, giay) {
  const serveUrl = await layGoi(v.goi);
  const props = {...v.props, w: v.w, h: v.h, fps: v.fps || 30, giay};
  const comp = await selectComposition({serveUrl, id: 'TISA', inputProps: props, logLevel: 'error'});
  fs.rmSync(v.ra, {recursive: true, force: true});
  fs.mkdirSync(v.ra, {recursive: true});
  const t0 = Date.now();
  await renderFrames({
    composition: comp,
    serveUrl,
    inputProps: props,
    outputDir: v.ra,
    imageFormat: 'png',
    concurrency: nhanh,
    logLevel: 'error',
    onStart: () => {},
    onFrameUpdate: () => {},
  });
  // đặt tên khung thống nhất k0000.png
  const ds = fs.readdirSync(v.ra).filter((f) => f.endsWith('.png')).sort();
  ds.forEach((f, i) => fs.renameSync(path.join(v.ra, f), path.join(v.ra, `k${String(i).padStart(4, '0')}.png`)));
  fs.writeFileSync(path.join(v.ra, 'xong.json'), JSON.stringify({so_khung: ds.length, fps: props.fps, w: v.w, h: v.h}));
  process.stderr.write(`  ${v.goi} ${v.props.templateId ?? v.props.id ?? ''}: ${ds.length} khung, ${((Date.now() - t0) / 1000).toFixed(1)} giây\n`);
}
// Mỗi graphic vẽ riêng: một mẫu lỗi (vd quá ngắn so với chuyển động của mẫu) thì thử lại dài hơn,
// vẫn lỗi thì bỏ riêng graphic đó (lõi tự dùng bản vẽ sẵn), không làm hỏng cả loạt.
for (const v of viec) {
  try {
    await ve1(v, v.giay);
  } catch (e1) {
    try {
      await ve1(v, Math.max(3, v.giay * 2));
    } catch (e2) {
      loi++;
      fs.rmSync(v.ra, {recursive: true, force: true});
      process.stderr.write(`  ! ${v.goi} ${v.props.templateId ?? v.props.id ?? ''} lỗi: ${String(e2 && e2.message || e2).slice(0, 200)}\n`);
    }
  }
}
if (loi) process.stderr.write(`  ${loi} graphic gốc lỗi, lõi dùng bản vẽ sẵn cho các graphic đó\n`);
process.exit(0);

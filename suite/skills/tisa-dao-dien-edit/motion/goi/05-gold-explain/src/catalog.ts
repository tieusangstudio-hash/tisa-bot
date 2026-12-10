export type Item={label:string;icon?:string;detail?:string;value?:string;atMs?:number;completeMs?:number};
export type GraphicProps={templateId:string;lead?:string;title?:string;subtitle?:string;keyword?:string;left?:string;right?:string;items?:Item[];image?:string;beforeImage?:string;afterImage?:string;position?:'left'|'right'|'center';tone?:'gold'|'red'|'green';durationMs?:number;stepMs?:number;compareAtMs?:number;sound?:boolean;transparent?:boolean};
export const catalog=[
 ['GE01','Tiêu đề trái','title','Từ khóa + dòng viết tay, đặt trái khuôn mặt',3000],
 ['GE02','Tiêu đề phải','title','Từ khóa + dòng viết tay, đặt phải khuôn mặt',3000],
 ['GE03','Cảnh báo đỏ','warning','Dòng dẫn trắng, chữ đỏ, nét gạch nhấn',3000],
 ['GE04','Phụ đề nền vàng','caption','Hai dòng trắng, cụm từ nền vàng',3000],
 ['GE05','Phụ đề khoanh tròn','caption','Vòng ellipse vàng vẽ quanh từ khóa',3000],
 ['GE06','Phụ đề gạch dưới','caption','Nét vàng vẽ dưới cụm quan trọng',3000],
 ['GE07','Danh sách icon ngang','icons','Bốn icon hiện lần lượt, đổi mục sáng',6000],
 ['GE08','Hai lợi ích','benefits','Hai icon nối đường cong, chuyển điểm nhấn',4500],
 ['GE09','Lưới phòng ban','grid','Bốn ô công việc, viền vàng chạy từng ô',6000],
 ['GE10','Checklist hoàn tất','checklist','Số vàng chuyển dấu tích xanh theo tiến độ',6000],
 ['GE11','Lộ trình nội dung','roadmap','Bốn hàng mốc nối dọc, hàng sau hiện dần',7500],
 ['GE12','Quy trình 3 bước','workflow','Ba thẻ đen nối mũi tên, kết quả xanh',6000],
 ['GE13','Dây chuyền 4 bước','workflow','Bốn thẻ nối lần lượt; dọc chuyển thành 2x2',7500],
 ['GE14','Vấn đề → giải pháp','comparison','Thanh đỏ thu thành cột trái, thẻ xanh xuất hiện',5000],
 ['GE15','Minh chứng trước–sau','evidence','Hai ảnh thật reveal cạnh nhau, nhãn rõ',5000],
 ['GE16','Bảng chỉ số','metrics','Bốn thẻ chỉ số hiện lần lượt; chỉ dùng dữ liệu thật',6000],
 ['GE17','Câu chốt','quote','Dấu ngoặc vàng, câu chốt trung tâm, thanh tiến độ',4500],
 ['GE18','Bước đang làm','spotlight','Mốc số lớn và thẻ mô tả đổi theo từng bước',6000],
 ['GE19','Chỉ dẫn đường link','link','Dòng dẫn + chữ lớn + mũi tên đi xuống, chèn trên nền tối',3500],
 ['GE20','CTA nền đen','cta','Quầng vàng, chữ hành động, ba chevron nhấp theo nhịp',3500]
].map(([id,name,family,description,duration])=>({id:String(id),name:String(name),family:String(family),description:String(description),durationMs:Number(duration)}));
export const demoProps=(id:string):GraphicProps=>({templateId:id,lead:'Cách làm đơn giản',title:['GE03'].includes(id)?'ĐỪNG LÀM\nMỌI VIỆC':['GE19','GE20'].includes(id)?'TÌM HIỂU\nTHÊM':['GE17'].includes(id)?'Ít thao tác hơn.\nTập trung vào điều quan trọng.':'TỐI ƯU\nCÔNG VIỆC',subtitle:'Giữ chất lượng trong từng bước',keyword:'TỰ ĐỘNG HÓA',left:'Làm mọi việc thủ công',right:'Xây quy trình có kiểm soát',items:[{label:'Nghiên cứu',icon:'search',detail:'Hiểu đúng nhu cầu',value:'Ví dụ 01'},{label:'Viết nội dung',icon:'pen',detail:'Chọn thông điệp rõ',value:'Ví dụ 02'},{label:'Dựng video',icon:'scissors',detail:'Dùng mẫu phù hợp',value:'Ví dụ 03'},{label:'Đo kết quả',icon:'chart',detail:'Đọc chỉ số thực',value:'Ví dụ 04'}],beforeImage:'backgrounds/evidence-before.png',afterImage:'backgrounds/evidence-after.png'});

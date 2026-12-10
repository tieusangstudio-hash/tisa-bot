export type Item={label:string;icon?:string;detail?:string;value?:string;atMs?:number;completeMs?:number;image?:string};
export type GraphicProps={templateId:string;lead?:string;title?:string;subtitle?:string;keyword?:string;chapter?:string;left?:string;right?:string;items?:Item[];image?:string;secondImage?:string;beforeImage?:string;afterImage?:string;beforeVideo?:string;afterVideo?:string;mediaInMs?:number;position?:'left'|'right'|'center';tone?:'gold'|'red'|'green';durationMs?:number;stepMs?:number;compareAtMs?:number;sound?:boolean;transparent?:boolean;demo?:boolean;sourceNote?:string;value?:number;unit?:string};
const rows=[
 ['GS01','Chữ nhấn theo ý','title','Chữ vàng lớn, dòng trắng trên/dưới, gradient mềm',3000],
 ['GS02','Tên chương trình','title','Tên hai dòng, dải kem-vàng chứa mô tả',3500],
 ['GS03','Tiêu đề chương','chapter','Số xám lớn phía sau, chữ vàng và sparkle ngắn',3500],
 ['GS04','Phụ đề trắng–vàng','caption','Một dòng trắng và cụm trọng tâm vàng',3000],
 ['GS05','Dải nhấn màu vàng','caption','Cụm chữ đen trên highlight vàng',3000],
 ['GS06','Gạch chân từ khóa','caption','Nét vàng reveal dưới câu chốt',3000],
 ['GS07','Câu hỏi chi phí','question','Câu hỏi lớn, lời giải thích trắng, không tự thêm số',3500],
 ['GS08','Checklist 3 hàng','checklist','Hàng tối, tick vàng, lần lượt hiện',5500],
 ['GS09','Sơ đồ 3 bước','workflow','Ba thumbnail so le, số thứ tự và đường nối',6500],
 ['GS10','Second Brain – thẻ chồng','cards','Ba thẻ kem vào lần lượt, xoay nhẹ và chồng lớp',6000],
 ['GS11','Nghiên cứu thị trường','research','Thẻ nhu cầu, ảnh minh họa và kết luận',5500],
 ['GS12','Demo trước–sau','comparison','Bảng sáng, trước nhỏ trắng đen, sau lớn có màu',6000],
 ['GS13','Hai màn hình điện thoại','proof','Hai tài khoản thực, nhãn nền tảng, kết quả có nguồn',6000],
 ['GS14','Trang bán hàng','browser','Cửa sổ trình duyệt, tiêu đề trắng/vàng, ba lợi ích',5500],
 ['GS15','Màn hình trước ngực','insert','Giữ mặt A-roll, chèn thao tác bo góc phía dưới',5000],
 ['GS16','Bảng chi phí–doanh thu','business','Biểu đồ/ảnh thật và ba hàng chỉ số',6000],
 ['GS17','Card cộng đồng','proof','Screenshot cộng đồng và chỉ số được cung cấp',5000],
 ['GS18','Card kết quả khách hàng','proof','Chân dung thật, tên, kết quả và nguồn',5000],
 ['GS19','So sánh thời gian','comparison','Hai giá trị trước/sau, không suy diễn hiệu quả',4500],
 ['GS20','Lộ trình 4 bước','roadmap','Bốn mốc nối theo thứ tự đọc',6500],
 ['GS21','Con số nhấn mạnh','counter','Đếm tới giá trị người dùng cung cấp',3500],
 ['GS22','Câu chốt trung tâm','quote','Câu kết ngắn và điểm nhấn vàng',4000],
 ['GS23','CTA chỉ link','cta','Chữ trắng/vàng, chevron đỏ, accent màu ngắn',3500],
 ['GS24','CTA kết video','cta','Nền tối, hành động chính và chỉ dẫn rõ',4000]
] as const;
export const catalog=rows.map(([id,name,family,description,durationMs])=>({id,name,family,description,durationMs}));
export const demoProps=(id:string):GraphicProps=>({templateId:id,demo:true,lead:'Ứng dụng vào công việc thực tế',title:id==='GS08'?'ỨNG DỤNG AI':id==='GS09'?'MỘT QUY TRÌNH':id==='GS03'?'NỀN TẢNG AI':id==='GS01'?'AI HỖ TRỢ':id==='GS02'?'HỆ THỐNG AI\nCHO DOANH NGHIỆP':id==='GS10'?'SECOND\nBRAIN':id==='GS14'?'TRANG\nBÁN HÀNG':id==='GS16'?'NHÌN RÕ\nKINH DOANH':id==='GS07'?'CHI PHÍ VÀO ĐÂU?':id==='GS23'?'LINK BÊN DƯỚI':id==='GS24'?'ĐĂNG KÝ NHẬN\nLỘ TRÌNH':id==='GS13'?'HAI KÊNH NỘI DUNG':id==='GS12'?'CÙNG MỘT VIDEO':id==='GS11'?'NGHIÊN CỨU\nTHỊ TRƯỜNG':id==='GS17'?'CỘNG ĐỒNG\nHỌC TẬP':id==='GS18'?'KẾT QUẢ\nTHỰC HÀNH':id==='GS19'?'THỜI GIAN\nTHỰC HIỆN':id==='GS20'?'MỘT QUY TRÌNH':id==='GS22'?'ÍT THAO TÁC HƠN.\nHIỂU CÔNG VIỆC HƠN.':'NỘI DUNG AI',subtitle:id==='GS08'?'ỨNG DỤNG AI':id==='GS09'?'MỘT QUY TRÌNH':id==='GS03'?'NỀN TẢNG AI':id==='GS01'?'AI HỖ TRỢ':id==='GS02'?'Từ kiến thức tới quy trình':id==='GS23'?'Xem thông tin chương trình':id==='GS24'?'Theo hướng dẫn trong phần mô tả':'Giữ chất lượng trong từng bước',keyword:'ỨNG DỤNG THỰC TẾ',chapter:'2',image:id==='GS18'?'demo/portrait.svg':id==='GS16'?'demo/chart.svg':id==='GS13'?'demo/phone-one.svg':id==='GS11'?'demo/classroom.svg':'demo/browser.svg',secondImage:'demo/phone-two.svg',beforeImage:'demo/before.svg',afterImage:'demo/after.svg',left:'Trước khi có quy trình',right:'Sau khi có quy trình',sourceNote:'NỘI DUNG MINH HỌA · THAY BẰNG DỮ LIỆU THẬT',value:24,unit:'mẫu đồ họa',items:[{image:'demo/video-edit.svg',label:id==='GS16'?'CHI PHÍ':id==='GS10'?'KIẾN THỨC CỦA BẠN':'NGHIÊN CỨU',detail:'Hiểu đúng nhu cầu',icon:'search',value:'Dữ liệu của bạn'},{image:'demo/classroom.svg',label:id==='GS16'?'DOANH THU':id==='GS10'?'GIỌNG VĂN CỦA BẠN':'SẢN PHẨM',detail:'Chọn thông điệp rõ',icon:'pen',value:'Dữ liệu của bạn'},{image:'demo/chart.svg',label:id==='GS16'?'LỢI NHUẬN':id==='GS10'?'KỊCH BẢN':'VẬN HÀNH',detail:'Kết nối công việc',icon:'chart',value:'Dữ liệu của bạn'},{label:'ĐO KẾT QUẢ',detail:'Đọc chỉ số thực',icon:'chart',value:'Dữ liệu của bạn'}]});

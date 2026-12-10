export type Item={label:string;detail?:string;value?:number;unit?:string;atMs?:number;image?:string};
export type GraphicProps={templateId:string;brand?:string;title?:string;subtitle?:string;keyword?:string;items?:Item[];images?:string[];image?:string;detailImage?:string;logo?:string;active?:number;durationMs?:number;stepMs?:number;sound?:boolean;sfx?:string;gain?:number;transparent?:boolean;panel?:boolean;demo?:boolean;accent?:string};
export const catalog=[
 ['ME01','Chữ đinh sau người','title','Nhấn một câu quan trọng; cần foreground alpha để chữ nằm sau người',4000],
 ['ME02','Từ khóa hiện dần','keywords','Xây ý từng cụm và đổi trạng thái màu hồng',4500],
 ['ME03','Mục lục năm chương','chapters','Năm thẻ, chương đang nói sáng và nổi hơn',5000],
 ['ME04','Danh sách có trạng thái','list','Thêm hàng và badge theo lời giải thích',5500],
 ['ME05','Bìa sách và tài liệu','cover','Bìa nổi giữa các trang vệ tinh bay vào',5000],
 ['ME06','Sách mở và lật trang','book','Trang xoay qua gáy, bóng phối cảnh và nhãn tuần tự',6500],
 ['ME07','Kim tự tháp kiến thức','pyramid','Video/ý chính ở trên, tầng tài liệu rộng dần bên dưới',6000],
 ['ME08','Hồ sơ xòe quạt','fan','Trang bung quạt rồi dàn hàng cùng nhãn điểm bán',5000],
 ['ME09','Checklist sáng từng dòng','checklist','Highlight/tích từng ý cần thực hiện',5500],
 ['ME10','Giao diện bật công cụ','ui','Panel, toggle và tài liệu đầu ra xuất hiện',5000],
 ['ME11','Phóng chi tiết tài liệu','spotlight','Trang tối lại, chi tiết thật nổi lên cùng đường dẫn',4500],
 ['ME12','So sánh hai phương án','compare','Hai thẻ có trạng thái và kết luận ngắn',5500],
 ['ME13','Mười trang mở đầu','pages','Dải trang, chấm tiến trình và phần đang nhấn',5000],
 ['ME14','Thời gian và tiến độ','progress','Thanh chạy, số thay đổi và các mốc thời gian',5000],
 ['ME15','Bảng chi phí tích lũy','cost','Các hàng chi phí xuất hiện, tổng tăng theo dữ liệu',5500],
 ['ME16','Ma trận cộng đồng','community','Avatar/biểu tượng gom lưới, số đếm trung tâm',5000],
 ['ME17','Bộ quà và tài sản','gift','Thẻ chính ở giữa, tài liệu mở sang hai bên',5000],
 ['ME18','Điểm số các nhánh','rating','Điểm/sao từng thẻ và nhấn nhánh đang phân tích',5500],
 ['ME19','Panel vỡ và huy hiệu','seal','Panel chia mảnh, chuyển sang vòng huy hiệu chất lượng',5500],
 ['ME20','CTA hồng–vàng','cta','Card kết, nút vàng và badge cam kết tùy nội dung',5000]
].map(([id,name,family,description,durationMs])=>({id:String(id),name:String(name),family:String(family),description:String(description),durationMs:Number(durationMs)}));
export const demoProps=(id:string):GraphicProps=>({templateId:id,brand:'TISA · MAGENTA EXPLAINER',demo:true,title:id==='ME01'?'BIẾN KIẾN THỨC\nTHÀNH TÀI SẢN':id==='ME20'?'BẮT ĐẦU\nTỪ MỘT Ý RÕ':'Tài liệu giúp hiểu sâu hơn',keyword:'TÀI LIỆU',subtitle:'NỘI DUNG MINH HỌA · thay bằng nguồn của bạn',items:id==='ME03'?[{label:'Ý chính'},{label:'Ebook'},{label:'Checklist'},{label:'Quy trình'},{label:'Bộ tài sản'}]:id==='ME15'?[{label:'Nghiên cứu',value:2,unit:'triệu'},{label:'Biên soạn',value:3,unit:'triệu'},{label:'Thiết kế',value:1,unit:'triệu'},{label:'Kiểm tra',value:2,unit:'triệu'}]:id==='ME18'?[{label:'Nội dung',value:4.8},{label:'Minh họa',value:4.5},{label:'Tài liệu',value:4.9},{label:'Trải nghiệm',value:3.2}]:id==='ME16'?[{label:'Thành viên minh họa',value:240}]:id==='ME14'?[{label:'Nghiên cứu',value:25},{label:'Viết',value:55},{label:'Kiểm tra',value:100}]:id==='ME12'?[{label:'Chỉ có video',detail:'Xem và ghi nhớ'},{label:'Video + tài liệu',detail:'Xem · thực hành · tra cứu'}]:[{label:'Hiểu đúng',detail:'Một ý trọng tâm'},{label:'Giải thích rõ',detail:'Có ví dụ cụ thể'},{label:'Thực hành',detail:'Checklist theo bước'},{label:'Đối chiếu',detail:'Giữ nguồn chính xác'}],active:2,images:Array.from({length:10},(_,i)=>`demo/page-${i%6+1}.png`),image:'demo/cover.png',detailImage:'demo/detail.png',logo:'icons/book.svg'});

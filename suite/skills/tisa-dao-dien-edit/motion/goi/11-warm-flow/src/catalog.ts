export const catalog = [
 {id:'WF01',name:'Hook vòng panel',title:'6 CÁCH LÀM\nTHÔNG MINH HƠN',hint:'Mở đầu bằng danh sách',number:6},
 {id:'WF02',name:'Thẻ số đĩa xoay',title:'KẾ HOẠCH NỘI DUNG',hint:'Giới thiệu từng mục',number:1},
 {id:'WF03',name:'Con số lợi ích',title:'TỐI ƯU\nTHỜI GIAN',hint:'Chỉ dùng số liệu đã được xác nhận',percent:80},
 {id:'WF04',name:'Headline gạch sáng',title:'Ý TƯỞNG RÕ\nHÀNH ĐỘNG NHANH',hint:'Nhấn một ý quan trọng'},
 {id:'WF05',name:'Hub nghiên cứu',title:'THU THẬP → PHÂN TÍCH',hint:'Sáu nguồn hội tụ',labels:['Đối thủ','Khách hàng','Dữ liệu','Xu hướng','Nội dung','Kết quả']},
 {id:'WF06',name:'Tìm kiếm hội tụ',title:'TỪ CÂU HỎI\nĐẾN CÂU TRẢ LỜI',hint:'Ba kênh cùng xử lý',labels:['Tìm kiếm','Trợ lý AI','Tri thức']},
 {id:'WF07',name:'Hệ thống thương hiệu',title:'MỘT BẢN SẮC\nBA THÀNH PHẦN',hint:'Màu sắc • Chữ • Giọng điệu'},
 {id:'WF08',name:'Chiến dịch đa kênh',title:'KẾ HOẠCH → TRIỂN KHAI',hint:'Bốn kênh được kích hoạt',labels:['Tìm kiếm','Email','Mạng xã hội','Video']},
 {id:'WF09',name:'Tài liệu kính phóng đại',title:'NHÌN RÕ\nĐẦU RA',hint:'Tài liệu và điểm cần chú ý'},
 {id:'WF10',name:'Giao diện + con trỏ',title:'TỪ Ý TƯỞNG\nĐẾN THAO TÁC',hint:'Đánh dấu đúng vùng giao diện'},
 {id:'WF11',name:'Trước và sau',title:'THAY ĐỔI NHÌN THẤY',hint:'So sánh hai trạng thái',labels:['Trước','Sau']},
 {id:'WF12',name:'Bốn bước quy trình',title:'LÀM THEO TỪNG BƯỚC',hint:'Mỗi bước có một nhiệm vụ',labels:['Nhận dữ liệu','Phân tích','Thực hiện','Kiểm tra']},
 {id:'WF13',name:'Hội đồng phản biện',title:'BA GÓC NHÌN\nMỘT QUYẾT ĐỊNH',hint:'Vai trò được minh họa bằng icon',labels:['Chiến lược','Nội dung','Dữ liệu']},
 {id:'WF14',name:'Thẻ trích dẫn',title:'RÕ Ý TRƯỚC.\nĐẸP HÌNH SAU.',hint:'Ý chính cần ghi nhớ'},
 {id:'WF15',name:'Timeline tiến độ',title:'TỪ BẮT ĐẦU\nĐẾN HOÀN THÀNH',hint:'Ba cột mốc',labels:['Chuẩn bị','Triển khai','Đánh giá']},
 {id:'WF16',name:'Biểu đồ kết quả',title:'DỮ LIỆU CÓ CÂU CHUYỆN',hint:'Các giá trị demo, thay bằng dữ liệu thật',values:[35,62,88],labels:['Giai đoạn 1','Giai đoạn 2','Giai đoạn 3']},
 {id:'WF17',name:'CTA nhận tài liệu',title:'NHẬN BỘ HƯỚNG DẪN',hint:'Một hành động, một từ khóa',keyword:'TISA'},
 {id:'WF18',name:'Ánh sáng chuyển ý',title:'CHUYỂN SANG\nÝ TIẾP THEO',hint:'Sweep màu ấm và chữ vào nhanh'},
] as const;
export type TemplateId = typeof catalog[number]['id'];
export type GraphicProps = {templateId:TemplateId; title?:string; subtitle?:string;
  number?:number; percent?:number; labels?:string[]; labelsAt?:number[]; values?:number[]; keyword?:string;
  screenshot?:string; transparent?:boolean; sound?:boolean; brand?:string};

// Gợi ý tìm kiếm của Google đi kèm kết quả tìm trên mạng. Google yêu cầu hiện nguyên HTML nhận được,
// nên đặt trong iframe, không sửa kiểu dáng và không ghi nhận lượt bấm.
export const SearchSuggestion = ({ html }) => html && (
  <section className="panel search-suggestion">
    <h3>Tìm thêm trên Google</h3>
    <iframe title="Gợi ý tìm kiếm của Google" srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox" />
  </section>
);

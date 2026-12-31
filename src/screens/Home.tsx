export function Home() {
  return (
    <main class="screen">
      <input
        class="search"
        type="search"
        aria-label="Tìm món để vẽ"
        placeholder="Hôm nay vẽ gì?"
      />
      <nav class="entrances">
        <a class="button" href="#/scene">
          Vẽ một cảnh
        </a>
        <a class="button" href="#/free">
          Vẽ tự do
        </a>
      </nav>
    </main>
  )
}

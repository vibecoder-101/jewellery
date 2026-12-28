export default function Brand({ footer = false }) {
  return (
    <a href="#top" className="brand-home" aria-label="Aabharana Closet home">
      <img
        src={
          footer ? '/brand/aabharana-closet.png' : '/brand/aabharana-seal.png'
        }
        width="1254"
        height="1254"
        fetchPriority={footer ? 'auto' : 'high'}
        alt="Aabharana Closet"
      />
    </a>
  );
}

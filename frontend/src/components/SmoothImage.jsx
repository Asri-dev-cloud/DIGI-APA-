import { useEffect, useRef, useState } from 'react';

export default function SmoothImage({
  src,
  alt = '',
  className = '',
  eager = false,
  ...rest
}) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(eager);

  useEffect(() => {
    if (eager) {
      setLoaded(true);
      return;
    }
    setLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth > 0));
  }, [src, eager]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`${className} ${eager ? '' : 'transition-opacity duration-300 ease-out'} ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
      {...rest}
    />
  );
}

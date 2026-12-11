import { useEffect, useRef, useState } from 'react';

export default function SmoothImage({
  src,
  alt = '',
  className = '',
  eager = false,
  ...rest
}) {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(Boolean(imgRef.current?.complete && imgRef.current?.naturalWidth > 0));
  }, [src]);

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`${className} transition-opacity duration-300 ease-out ${
        loaded ? 'opacity-100' : 'opacity-0'
      }`}
      {...rest}
    />
  );
}

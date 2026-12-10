function StepBadge({ num }) {
  return (
    <span className="inline-flex items-center justify-center w-4 h-4 sm:w-6 sm:h-6 rounded-full bg-[#0F4C36] text-[#A3D929] font-display font-extrabold text-[9px] sm:text-xs shrink-0">
      {num}
    </span>
  );
}

export default function CaraKerjaInfografis({ steps }) {
  const [s1, s2, s3, s4, s5] = steps;

  return (
    <div className="max-w-5xl mx-auto space-y-2.5 sm:space-y-5">
      {/* Row 1: 3 Vertical Comic Panels (Always 3 Columns on Mobile & Desktop) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-5">
        {[
          { data: s1, num: 1, img: '/bh%201.1.png', imgClass: 'w-full max-h-36 sm:max-h-72 object-contain object-bottom' },
          { data: s2, num: 2, img: '/bh%202.1.png', imgClass: 'w-full max-h-36 sm:max-h-72 scale-110 origin-bottom object-contain object-bottom' },
          { data: s3, num: 3, img: '/bh%203.png', imgClass: 'w-full max-h-36 sm:max-h-72 object-contain object-bottom' },
        ].map(({ data, num, img, imgClass }) => (
          <div
            key={num}
            className="rounded-xl sm:rounded-[22px] border-[1.5px] sm:border-2 border-[#0F4C36] bg-[#F6F1D8] flex flex-col justify-between overflow-hidden"
          >
            <div className="p-2 sm:p-5 pb-1 sm:pb-2 space-y-1 sm:space-y-1.5">
              <div className="flex items-start sm:items-center gap-1 sm:gap-2">
                <StepBadge num={num} />
                <h3 className="font-display text-[9px] sm:text-base font-extrabold uppercase tracking-tight text-[#0F4C36] leading-tight">
                  {data.title}
                </h3>
              </div>
              <p className="text-[8px] sm:text-[13px] text-[#436152] leading-snug sm:leading-relaxed">
                {data.description}
              </p>
            </div>

            <div className="w-full flex items-end justify-center pt-1">
              <img
                src={img}
                alt={data.title}
                className={`${imgClass} block mix-blend-multiply select-none`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Wide Panel 4 (Always 2 Columns Left-Text / Right-Image) */}
      <div className="rounded-xl sm:rounded-[22px] border-[1.5px] sm:border-2 border-[#0F4C36] bg-[#F6F1D8] overflow-hidden">
        <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center">
          <div className="col-span-6 sm:col-span-5 p-3 sm:p-7 space-y-1 sm:space-y-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <StepBadge num={4} />
              <h3 className="font-display text-[11px] sm:text-xl font-extrabold uppercase tracking-tight text-[#0F4C36] leading-tight">
                {s4.title}
              </h3>
            </div>
            <p className="text-[9px] sm:text-sm text-[#436152] leading-snug sm:leading-relaxed">
              {s4.description}
            </p>
          </div>

          <div className="col-span-6 sm:col-span-7 flex items-center justify-end overflow-hidden">
            <img
              src="/bh%204.png"
              alt={s4.title}
              className="w-full max-w-[440px] h-auto -my-5 sm:-my-20 object-contain object-right mix-blend-multiply select-none"
            />
          </div>
        </div>
      </div>

      {/* Row 3: Wide Panel 5 (Always 2 Columns Left-Text / Right-Image) */}
      <div className="rounded-xl sm:rounded-[22px] border-[1.5px] sm:border-2 border-[#0F4C36] bg-[#F6F1D8] overflow-hidden">
        <div className="grid grid-cols-12 gap-2 sm:gap-4 items-end">
          <div className="col-span-6 sm:col-span-7 p-3 sm:p-7 self-center space-y-1 sm:space-y-2">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <StepBadge num={5} />
              <h3 className="font-display text-[11px] sm:text-xl font-extrabold uppercase tracking-tight text-[#0F4C36]">
                {s5.title}
              </h3>
            </div>
            <p className="text-[9px] sm:text-sm text-[#436152] leading-snug sm:leading-relaxed">
              {s5.description}
            </p>
          </div>

          <div className="col-span-6 sm:col-span-5 flex items-end justify-end overflow-hidden px-2 pt-2 sm:px-6 sm:pt-4 pb-0">
            <img
              src="/bh%205.png"
              alt={s5.title}
              className="w-full max-w-[360px] max-h-40 sm:max-h-64 h-auto -mb-1 sm:-mb-2 object-contain object-bottom mix-blend-multiply select-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

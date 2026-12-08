export function Art({ kind = 'area' }: { kind?: string }) {
  return (
    <div className={`art art-${kind}`} aria-hidden="true">
      {kind === 'area' ? (
        <>
          <div className="grid-plane" />
          <div className="block block-one" />
          <div className="block block-two" />
          <div className="block block-three" />
          <span className="measure">a × h</span>
        </>
      ) : kind === 'orbit' ? (
        <>
          <i className="orbit-ring" />
          <i className="planet sun" />
          <i className="planet earth" />
          <i className="planet moon" />
        </>
      ) : kind === 'letters' ? (
        <>
          <b className="tile tile-a">he</b>
          <b className="tile tile-b">ce</b>
          <b className="tile tile-c">le</b>
        </>
      ) : (
        <>
          <div className="block block-one" />
          <div className="block block-two" />
          <div className="block block-three" />
        </>
      )}
    </div>
  );
}

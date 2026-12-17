export default function NeuralCoreSection({ userName = 'Cris' }) {
  return (
    <div className="alice-greeting">
      <p className="font-body text-[15px] leading-[24px] text-on-surface text-center">
        Hola {userName}, lista para ayudar.
      </p>
    </div>
  );
}

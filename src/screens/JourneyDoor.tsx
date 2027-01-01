import picture from "../journey/door.avif";

/** The way into the journey through the nervous system. It's a page of its own (journey.html), dark in both themes, so this looks like it. */
export const JourneyDoor = () => (
  <a href={`${import.meta.env.BASE_URL}journey.html`} class="journey-door">
    <img src={picture} width={640} height={480} alt="" />
    <span>
      <b>Inside the nervous system</b>
      <span>A 35-minute journey through the brain and nerves</span>
    </span>
  </a>
);

import LegalDocument, { ContactDetails, List, P, Placeholder, Section } from "../components/legal/Legal.jsx";

export default function PrivacyPage() {
  return (
    <LegalDocument title="Privacy Policy">
      <Section number={1} title="Information collected">
        <P>The Service holds the information you give it:</P>
        <List>
          <li><b>Account:</b> your name, email address and password. Only a one-way hash of the password is stored.</li>
          <li>
            <b>Trade records:</b> pair, date, buy or sell, entry method, market conditions, confluences, risk level, RR ratio, maximum RR,
            result, P&amp;L and your notes, any other trade details you submit, plus an internal ID and the times each record was created and
            last changed.
          </li>
          <li><b>Your own options:</b> any extra entry methods, confluences or risk levels you add.</li>
          <li><b>Photos:</b> any images you attach to a trade, with their file names and sizes. Images are kept exactly as uploaded, including any details embedded in them.</li>
          <li>
            <b>Support messages:</b> the topic, name, email, subject and message you write, and the file name (not the contents) of any
            screenshot you pick.
          </li>
        </List>
        <P>
          The Service does not use analytics, advertising or tracking code, and it does not ask for payment details, your location or access
          to your broker account.
        </P>
      </Section>

      <Section number={2} title="How your data is used">
        <P>Your data is used only to run the Service:</P>
        <List>
          <li>to log you in and keep your records separate from other people’s;</li>
          <li>to list your trades and work out your statistics and calendar;</li>
          <li>to greet you by first name and pre-fill your name and email on the Support form;</li>
          <li>to remember the extra options you have added;</li>
          <li>to read and act on support messages.</li>
        </List>
        <P>It is not used for profiling, advertising or sold to anyone.</P>
      </Section>

      <Section number={3} title="Data storage and retention">
        <P>Your data is sent to our server and saved in its database.</P>
        <List>
          <li>Trades and your own options stay until you delete them or your account is deleted.</li>
          <li>Photos are kept in file storage until you remove them or delete the trade they belong to.</li>
          <li>Your account stays until it is deleted.</li>
          <li>Support messages are stored in the database. No email is sent automatically.</li>
        </List>
        <P>
          <Placeholder>retention period for accounts, support messages and backups</Placeholder>
        </P>
      </Section>

      <Section number={4} title="Cookies">
        <P>The Service sets two cookies, both needed to keep you logged in. Scripts on the page cannot read them:</P>
        <List>
          <li><b>“mm_access”</b>: proves who you are; it expires after a few minutes.</li>
          <li><b>“mm_refresh”</b>: renews the first one so you stay logged in; logging out cancels it.</li>
        </List>
        <P>
          If you used an earlier version of the Service, that version’s data may still be in your browser’s local storage. It is not sent
          anywhere unless you import it, and clearing this site’s data removes it.
        </P>
      </Section>

      <Section number={5} title="Third-party services">
        <P>
          There are no analytics, advertising, payment, social log-in or font services, and the fonts and images that make up the interface are
          served with the Service itself.
        </P>
        <P>
          Your data is processed by the providers that host the application, its database and its photo storage (
          <Placeholder>hosting, database and storage provider names</Placeholder>). Like any website, they may receive technical details such as your IP
          address. The server uses IP addresses briefly to limit repeated log-in and support requests.
        </P>
        <P>If an email service or other third party is added later, this policy must be updated first.</P>
      </Section>

      <Section number={6} title="Data security and sharing">
        <P>
          Passwords are hashed, log-in cookies are hidden from page scripts, and each account can only reach its own records. Photos are in private storage and open through links that expire after an hour; anyone you give such a link to can view that photo until it does. No system is
          perfectly secure, and the people who run the Service can access stored records.
        </P>
        <P>We do not sell your data or share it with anyone except the providers described above, or where the law requires it.</P>
      </Section>

      <Section number={7} title="User rights and data deletion">
        <List>
          <li>View and edit your trades in the Trade log, and delete any trade you no longer want.</li>
          <li>Change your name or email from your profile.</li>
          <li>To have your account and everything in it deleted, or to get a copy of your data, contact us.</li>
        </List>
        <P>
          Depending on where you live you may have additional rights under local data protection law.{" "}
          <Placeholder>rights, legal bases and how to make a request, to be added after legal review</Placeholder>
        </P>
      </Section>

      <Section number={8} title="Policy updates">
        <P>
          We may update this policy from time to time. The “Last updated” date at the top shows when it last changed. If the way your data is
          handled changes, this policy will be updated first.
        </P>
      </Section>

      <Section number={9} title="Contact information">
        <P>
          For privacy questions, please get in touch. Operator: <Placeholder>operator or company name</Placeholder>.
        </P>
        <ContactDetails />
      </Section>
    </LegalDocument>
  );
}

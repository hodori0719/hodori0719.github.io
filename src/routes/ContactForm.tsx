import React from 'react';
import ObfuscatedEmail from '../components/ObfuscatedEmail';
import ExternalLink from '../components/ExternalLink';
import usePageTitle from '../components/usePageTitle';

export default function Contact() {
  usePageTitle('Contact');
  const [result, setResult] = React.useState("");

  const onSubmit = async (event:any) => {
    event.preventDefault();
    setResult("Sending....");
    const formData = new FormData(event.target);

    formData.append("access_key", "ca9d8640-fa0a-41cf-a5d5-5d1204ac714c");

    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (data.success) {
      setResult("Form Submitted Successfully");
      event.target.reset();
    } else {
      console.log("Error—please try again", data);
      setResult(data.message);
    }
  };

  return (
    <>
        <p>For any messages, please reach me at <ObfuscatedEmail />.  Alternatively, you can reach me through <ExternalLink href="https://www.linkedin.com/in/juneyoo/">LinkedIn</ExternalLink>.</p>
{/*         <form onSubmit={onSubmit}>
      <h2>Name</h2>
        <input type="text" name="name" required/>
        <h2>Email</h2>
        <input type="email" name="email" required/>
        <h2>Message</h2>
        <textarea name="message" required></textarea>

        <button type="submit">Submit</button>
      </form>
      { result &&
        <span className='formResult'>{result}</span>
      } */}
    </>
  );
}
<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import FooterBar from '../lib/components/FooterBar.svelte';
	import { fade } from 'svelte/transition';

	import { getAllContacts } from '../lib/utils/contactManager';

	let contacts = [];
	let isDarkMode;
	let visible = false;

	async function fetchContacts() {
		try {
			contacts = await getAllContacts();
		} catch (e) {
			console.error('Error fetching contacts:', e);
		}
	}

	onMount(() => {
		fetchContacts();
		setTimeout(() => {
			visible = true;
		}, 100);
	});

	function openChat(myName, friendName) {
		goto(`/chat?myName=${myName}&friendName=${friendName}`);
	}

</script>


	<div class="contact-list">
		{#if visible}
			{#each contacts as contact}
				<button
					class="contact-button"
					on:click={() => openChat(contact.MyName, contact.FriendName)}
					in:fade={{ duration: 400 }}
				>
					{contact.FriendName}
				</button>
			{/each}
		{/if}
	</div>
    
<FooterBar/>

<style>
.contact-list {
	padding-bottom: 80px; /* Add padding to the bottom of the contact list */
}
</style>

<?php
/**
 * Store & brand settings — the facts the storefront shows everywhere
 * (address, hours, WhatsApp number, socials, announcement bar, story) in one
 * wp-admin screen and one API call (GET /baig/v1/site).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function bc_site_defaults() {
	return array(
		'tagline'             => 'Unstitched fabric, chosen by hand.',
		'about_story'         => "Baig Cloth is a fabric shop in Faisalabad. We sell lawn, cotton, wash & wear, karandi and embroidered unstitched pieces for men and women, and keep ordering simple: message us on WhatsApp.",
		'address'             => "Faisalabad, Punjab",
		'city'                => 'Faisalabad',
		'phone_display'       => '+92 326 5382969',
		'whatsapp'            => '923265382969',
		'email'               => '',
		'hours'               => '',
		'map_url'             => '',
		'map_lat'             => '',
		'map_lng'             => '',
		'instagram_url'       => '',
		'facebook_url'        => '',
		'tiktok_url'          => '',
		'youtube_url'         => '',
		'announcement_text'   => 'Order any piece on WhatsApp',
		'announcement_url'    => '/policies',
		'announcement_active' => '0',
		'delivery_note'       => '',
		'established'         => '',
	);
}

function bc_get_site_settings() {
	$saved = get_option( 'bc_site', array() );
	$site  = array_merge( bc_site_defaults(), is_array( $saved ) ? $saved : array() );
	// The old default was a city-wide search, not the shop; sites that saved
	// it (the seed command stores every default) must not offer it as directions.
	if ( 'https://maps.google.com/?q=Faisalabad' === $site['map_url'] ) {
		$site['map_url'] = '';
	}
	return $site;
}

function bc_sanitize_site_settings( $input ) {
	$defaults = bc_site_defaults();
	$out      = array();
	$input    = is_array( $input ) ? $input : array();
	foreach ( $defaults as $key => $default ) {
		$raw = isset( $input[ $key ] ) ? $input[ $key ] : '';
		switch ( $key ) {
			case 'about_story':
			case 'address':
			case 'hours':
			case 'delivery_note':
				$out[ $key ] = sanitize_textarea_field( $raw );
				break;
			case 'whatsapp':
				$digits = preg_replace( '/\D+/', '', (string) $raw );
				if ( 0 === strpos( $digits, '00' ) ) {
					$digits = substr( $digits, 2 );
				} elseif ( 0 === strpos( $digits, '0' ) ) {
					$digits = '92' . substr( $digits, 1 );
				} elseif ( 10 === strlen( $digits ) && '3' === $digits[0] ) {
					$digits = '92' . $digits;
				}
				if ( strlen( $digits ) < 11 || strlen( $digits ) > 15 ) {
					// Blank or implausible: keep the last good number, never save a dead one.
					$prev   = get_option( 'bc_site', array() );
					$prev   = is_array( $prev ) && ! empty( $prev['whatsapp'] ) ? preg_replace( '/\D+/', '', (string) $prev['whatsapp'] ) : '';
					$digits = strlen( $prev ) >= 11 && strlen( $prev ) <= 15 ? $prev : $default;
					if ( function_exists( 'add_settings_error' ) ) {
						add_settings_error( 'bc_site', 'bc_whatsapp_invalid', __( 'WhatsApp number was not saved: enter it with the country code, e.g. 923265382969.', 'baig-cloth-headless' ) );
					}
				}
				$out[ $key ] = $digits;
				break;
			case 'announcement_url':
				$out[ $key ] = bc_sanitize_link( $raw );
				break;
			case 'email':
				$out[ $key ] = sanitize_email( $raw );
				break;
			case 'map_url':
			case 'instagram_url':
			case 'facebook_url':
			case 'tiktok_url':
			case 'youtube_url':
				$out[ $key ] = $raw ? esc_url_raw( $raw, array( 'http', 'https' ) ) : '';
				break;
			case 'announcement_active':
				$out[ $key ] = empty( $raw ) ? '0' : '1';
				break;
			case 'map_lat':
			case 'map_lng':
				$out[ $key ] = is_numeric( $raw ) ? (string) (float) $raw : '';
				break;
			default:
				$out[ $key ] = sanitize_text_field( $raw );
		}
	}
	return $out;
}

function bc_register_site_settings() {
	register_setting( 'bc_site_group', 'bc_site', array( 'type' => 'array', 'sanitize_callback' => 'bc_sanitize_site_settings' ) );
}
add_action( 'admin_init', 'bc_register_site_settings' );

function bc_site_settings_menu() {
	add_submenu_page( 'edit.php?post_type=bc_product', __( 'Store & brand', 'baig-cloth-headless' ), __( 'Store & brand', 'baig-cloth-headless' ), 'manage_options', 'bc-site', 'bc_render_site_settings_page' );
}
add_action( 'admin_menu', 'bc_site_settings_menu' );

function bc_render_site_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'Not allowed.', 'baig-cloth-headless' ) );
	}
	$s      = bc_get_site_settings();
	$fields = array(
		array( 'Brand', null, null ),
		array( 'tagline', __( 'Tagline', 'baig-cloth-headless' ), 'text' ),
		array( 'about_story', __( 'Our story', 'baig-cloth-headless' ), 'textarea' ),
		array( 'established', __( 'Established (year)', 'baig-cloth-headless' ), 'text' ),
		array( 'Contact & store', null, null ),
		array( 'whatsapp', __( 'WhatsApp number (digits only, with country code)', 'baig-cloth-headless' ), 'text' ),
		array( 'phone_display', __( 'Phone as shown', 'baig-cloth-headless' ), 'text' ),
		array( 'email', __( 'Email', 'baig-cloth-headless' ), 'text' ),
		array( 'address', __( 'Address (one line per row)', 'baig-cloth-headless' ), 'textarea' ),
		array( 'city', __( 'City', 'baig-cloth-headless' ), 'text' ),
		array( 'hours', __( 'Opening hours — one per line as "Days|Hours"', 'baig-cloth-headless' ), 'textarea' ),
		array( 'map_url', __( 'Google Maps link', 'baig-cloth-headless' ), 'text' ),
		array( 'map_lat', __( 'Map latitude', 'baig-cloth-headless' ), 'text' ),
		array( 'map_lng', __( 'Map longitude', 'baig-cloth-headless' ), 'text' ),
		array( 'delivery_note', __( 'Delivery note', 'baig-cloth-headless' ), 'textarea' ),
		array( 'Social', null, null ),
		array( 'instagram_url', __( 'Instagram URL', 'baig-cloth-headless' ), 'text' ),
		array( 'facebook_url', __( 'Facebook URL', 'baig-cloth-headless' ), 'text' ),
		array( 'tiktok_url', __( 'TikTok URL', 'baig-cloth-headless' ), 'text' ),
		array( 'youtube_url', __( 'YouTube URL', 'baig-cloth-headless' ), 'text' ),
		array( 'Announcement bar', null, null ),
		array( 'announcement_active', __( 'Show announcement bar', 'baig-cloth-headless' ), 'checkbox' ),
		array( 'announcement_text', __( 'Announcement text', 'baig-cloth-headless' ), 'text' ),
		array( 'announcement_url', __( 'Announcement link (optional)', 'baig-cloth-headless' ), 'text' ),
	);
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Store & brand', 'baig-cloth-headless' ); ?></h1>
		<?php settings_errors( 'bc_site' ); ?>
		<p><?php esc_html_e( 'Everything the storefront says about the shop — shown in the header, footer, store page and WhatsApp buttons.', 'baig-cloth-headless' ); ?></p>
		<form method="post" action="options.php">
			<?php settings_fields( 'bc_site_group' ); ?>
			<table class="form-table">
				<?php foreach ( $fields as list( $key, $label, $type ) ) : ?>
					<?php if ( null === $type ) : ?>
						<tr><th colspan="2"><h2 style="margin:1.5em 0 0"><?php echo esc_html( $key ); ?></h2></th></tr>
						<?php continue; ?>
					<?php endif; ?>
					<tr>
						<th scope="row"><label for="bc_site_<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></label></th>
						<td>
							<?php if ( 'textarea' === $type ) : ?>
								<textarea name="bc_site[<?php echo esc_attr( $key ); ?>]" id="bc_site_<?php echo esc_attr( $key ); ?>" rows="4" class="large-text"><?php echo esc_textarea( $s[ $key ] ); ?></textarea>
							<?php elseif ( 'checkbox' === $type ) : ?>
								<input type="checkbox" name="bc_site[<?php echo esc_attr( $key ); ?>]" id="bc_site_<?php echo esc_attr( $key ); ?>" value="1" <?php checked( $s[ $key ], '1' ); ?> />
							<?php else : ?>
								<input type="text" name="bc_site[<?php echo esc_attr( $key ); ?>]" id="bc_site_<?php echo esc_attr( $key ); ?>" value="<?php echo esc_attr( $s[ $key ] ); ?>" class="regular-text" />
							<?php endif; ?>
						</td>
					</tr>
				<?php endforeach; ?>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}

/** Public shape of the settings (hours parsed into rows). */
function bc_serialize_site() {
	$s     = bc_get_site_settings();
	$hours = array();
	foreach ( preg_split( '/\r?\n/', (string) $s['hours'] ) as $line ) {
		$line = trim( $line );
		if ( '' === $line ) {
			continue;
		}
		$parts   = array_map( 'trim', explode( '|', $line, 2 ) );
		$hours[] = array( 'days' => $parts[0], 'hours' => isset( $parts[1] ) ? $parts[1] : '' );
	}
	return array(
		'name'          => 'Baig Cloth',
		'tagline'       => $s['tagline'],
		'about_story'   => $s['about_story'],
		'established'   => $s['established'],
		'whatsapp'      => '' !== $s['whatsapp'] ? $s['whatsapp'] : bc_site_defaults()['whatsapp'],
		'phone_display' => $s['phone_display'],
		'email'         => $s['email'],
		'address'       => array_values( array_filter( array_map( 'trim', preg_split( '/\r?\n/', (string) $s['address'] ) ) ) ),
		'city'          => $s['city'],
		'hours'         => $hours,
		'map'           => array(
			'url' => $s['map_url'],
			'lat' => '' === $s['map_lat'] ? null : (float) $s['map_lat'],
			'lng' => '' === $s['map_lng'] ? null : (float) $s['map_lng'],
		),
		'social'        => array_filter(
			array(
				'instagram' => $s['instagram_url'],
				'facebook'  => $s['facebook_url'],
				'tiktok'    => $s['tiktok_url'],
				'youtube'   => $s['youtube_url'],
			)
		),
		'announcement'  => '1' === $s['announcement_active'] && '' !== $s['announcement_text']
			? array( 'text' => $s['announcement_text'], 'url' => $s['announcement_url'] )
			: null,
		'delivery_note' => $s['delivery_note'],
	);
}

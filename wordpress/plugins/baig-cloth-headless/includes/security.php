<?php
/**
 * Hardening for the CMS site. This WordPress only exists to serve the
 * storefront's public catalog API and the owner's wp-admin, so everything
 * else a stock install exposes is switched off:
 *
 *   - XML-RPC and pingbacks (the usual brute-force / amplification entry)
 *   - version disclosure, the theme/plugin file editor
 *   - username discovery (REST users route, ?author=N, users sitemap)
 *   - the rest of the REST API for visitors who are not signed in
 *   - unlimited password guessing on wp-login (5 tries, then a 15 min lock)
 *   - unlimited hammering of the public catalog API (per-IP minute budget)
 *
 * Every limit is filterable so a host with unusual needs can relax it.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'DISALLOW_FILE_EDIT' ) ) {
	define( 'DISALLOW_FILE_EDIT', true );
}

add_filter( 'xmlrpc_enabled', '__return_false' );
add_filter( 'pings_open', '__return_false', 20 );
add_filter( 'comments_open', '__return_false', 20 );
add_filter( 'the_generator', '__return_empty_string' );
remove_action( 'wp_head', 'wp_generator' );
remove_action( 'wp_head', 'rsd_link' );
remove_action( 'wp_head', 'wlwmanifest_link' );

add_filter(
	'wp_headers',
	function ( $headers ) {
		unset( $headers['X-Pingback'] );
		$headers['X-Content-Type-Options'] = 'nosniff';
		$headers['X-Frame-Options']        = 'SAMEORIGIN';
		$headers['Referrer-Policy']        = 'strict-origin-when-cross-origin';
		$headers['Permissions-Policy']     = 'camera=(), microphone=(), geolocation=(), payment=(), usb=()';
		return $headers;
	}
);

// xmlrpc_enabled only disables authenticated methods; refuse the endpoint outright.
if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
	status_header( 403 );
	exit( 'XML-RPC is disabled.' );
}

add_filter(
	'rest_post_dispatch',
	function ( $response ) {
		if ( $response instanceof WP_REST_Response ) {
			$response->header( 'X-Frame-Options', 'SAMEORIGIN' );
			$response->header( 'Referrer-Policy', 'strict-origin-when-cross-origin' );
		}
		return $response;
	}
);

/** The visitor's address as the web server saw it. Forwarded-For headers are client-supplied and ignored. */
function bc_client_ip() {
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	return filter_var( $ip, FILTER_VALIDATE_IP ) ? $ip : '0.0.0.0';
}

// ---------------------------------------------------------------------------
// Username discovery
// ---------------------------------------------------------------------------

add_filter(
	'rest_endpoints',
	function ( $endpoints ) {
		if ( is_user_logged_in() ) {
			return $endpoints;
		}
		foreach ( array_keys( $endpoints ) as $route ) {
			if ( 0 === strpos( $route, '/wp/v2/users' ) ) {
				unset( $endpoints[ $route ] );
			}
		}
		return $endpoints;
	}
);

add_action(
	'template_redirect',
	function () {
		if ( ( is_author() || isset( $_GET['author'] ) ) && ! is_user_logged_in() ) { // phpcs:ignore WordPress.Security.NonceVerification
			wp_safe_redirect( home_url( '/' ), 301 );
			exit;
		}
	}
);

add_filter(
	'wp_sitemaps_add_provider',
	function ( $provider, $name ) {
		return 'users' === $name ? false : $provider;
	},
	10,
	2
);

// ---------------------------------------------------------------------------
// REST: visitors get the catalog API and nothing else
// ---------------------------------------------------------------------------

function bc_current_rest_route() {
	$route = isset( $GLOBALS['wp']->query_vars['rest_route'] ) ? (string) $GLOBALS['wp']->query_vars['rest_route'] : '';
	return '/' . trim( $route, '/' );
}

add_filter(
	'rest_authentication_errors',
	function ( $result ) {
		if ( true === $result || is_wp_error( $result ) || is_user_logged_in() ) {
			return $result;
		}
		$route = bc_current_rest_route();
		if ( '/' === $route || 0 === strpos( $route, '/baig/v1' ) ) {
			return $result;
		}
		return new WP_Error( 'rest_forbidden', __( 'Sign in to use this endpoint.', 'baig-cloth-headless' ), array( 'status' => 401 ) );
	},
	20
);

/**
 * Per-IP budget for the public catalog API. Generous on purpose: Pakistani
 * mobile carriers put many customers behind one address, and one storefront
 * page load is 3-6 requests. Signed-in admins are never limited.
 */
add_filter(
	'rest_pre_dispatch',
	function ( $response, $server, $request ) {
		if ( null !== $response || is_user_logged_in() || 0 !== strpos( $request->get_route(), '/baig/v1' ) ) {
			return $response;
		}
		$limit = (int) apply_filters( 'bc_api_requests_per_minute', 600 );
		if ( $limit <= 0 ) {
			return $response;
		}
		$key  = 'bc_rl_' . md5( bc_client_ip() . '|' . gmdate( 'YmdHi' ) );
		$used = (int) get_transient( $key );
		if ( $used >= $limit ) {
			$too_many = new WP_REST_Response( array( 'detail' => 'Too many requests. Please try again in a minute.' ), 429 );
			$too_many->header( 'Retry-After', '60' );
			return $too_many;
		}
		set_transient( $key, $used + 1, 2 * MINUTE_IN_SECONDS );
		return $response;
	},
	5,
	3
);

// ---------------------------------------------------------------------------
// wp-login: lock an address out after repeated failures
// ---------------------------------------------------------------------------

function bc_login_lock_key() {
	return 'bc_login_' . md5( bc_client_ip() );
}

add_action(
	'wp_login_failed',
	function () {
		$key   = bc_login_lock_key();
		$fails = (int) get_transient( $key );
		set_transient( $key, $fails + 1, (int) apply_filters( 'bc_login_lock_seconds', 15 * MINUTE_IN_SECONDS ) );
	}
);

add_filter(
	'authenticate',
	function ( $user ) {
		$max = (int) apply_filters( 'bc_login_max_attempts', 5 );
		if ( $max > 0 && (int) get_transient( bc_login_lock_key() ) >= $max ) {
			return new WP_Error( 'bc_locked', __( 'Too many failed sign-in attempts. Please wait 15 minutes and try again.', 'baig-cloth-headless' ) );
		}
		return $user;
	},
	99
);

add_action(
	'wp_login',
	function () {
		delete_transient( bc_login_lock_key() );
	}
);

/** One message for every failure, so the form never confirms that a username exists. */
add_filter(
	'login_errors',
	function ( $error ) {
		global $errors;
		if ( is_wp_error( $errors ) && array_intersect( array( 'invalid_username', 'invalid_email', 'incorrect_password' ), $errors->get_error_codes() ) ) {
			return __( 'Incorrect username or password.', 'baig-cloth-headless' );
		}
		return $error;
	}
);
